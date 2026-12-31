/**
 * Turns the CAD tool's output into the small files that the dashboard draws.
 *
 *   node to-glb.mjs model <built.json> <folder with the .part.txt files> <out.glb>
 *   node to-glb.mjs strap-tests <folder with the .stress.txt files> <out.glb>
 *   node to-glb.mjs studio <watch.js from ../studio/scripts/web.py> <out.glb>
 *
 * Lengths stay in mm. The CAD files have Z up and the front toward -Y, so points are turned to
 * glTF's Y up and front toward +Z.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

const FLOAT = 5126;
const UINT32 = 5125;
const TYPES = { POSITION: 'VEC3', NORMAL: 'VEC3', TEXCOORD_0: 'VEC2' };
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** Builds a .glb file piece by piece. */
class Glb {
	#pieces = [];
	#length = 0;
	#json = {
		asset: { version: '2.0', generator: 'gps-watch to-glb.mjs' },
		scene: 0,
		scenes: [{ nodes: [] }],
		nodes: [],
		meshes: [],
		materials: [],
		accessors: [],
		bufferViews: []
	};

	#store(array, type, componentType, target) {
		const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
		this.#json.bufferViews.push({
			buffer: 0,
			byteOffset: this.#length,
			byteLength: bytes.length,
			target
		});
		this.#pieces.push(bytes);
		this.#length += bytes.length;
		const size = { SCALAR: 1, VEC2: 2, VEC3: 3 }[type];
		const accessor = {
			bufferView: this.#json.bufferViews.length - 1,
			componentType,
			count: array.length / size,
			type
		};
		if (type === 'VEC3') {
			const axes = [0, 1, 2].map((axis) => array.filter((_, i) => i % 3 === axis));
			accessor.min = axes.map((values) => values.reduce((a, b) => Math.min(a, b)));
			accessor.max = axes.map((values) => values.reduce((a, b) => Math.max(a, b)));
		}
		return this.#json.accessors.push(accessor) - 1;
	}

	/** `parts` are the pieces of one body, each with its own color. */
	add(name, parts, extras) {
		const primitives = parts.map(({ color, index, ...attributes }) => {
			const primitive = {
				attributes: Object.fromEntries(
					Object.entries(attributes).map(([key, array]) => [
						key,
						this.#store(array, TYPES[key] ?? 'SCALAR', FLOAT, 34962)
					])
				),
				indices: this.#store(index, 'SCALAR', UINT32, 34963)
			};
			if (color) primitive.material = this.#material(color);
			return primitive;
		});
		const mesh = this.#json.meshes.push({ primitives }) - 1;
		this.#json.scenes[0].nodes.push(this.#json.nodes.push({ name, mesh, extras }) - 1);
	}

	#material(color) {
		const { materials } = this.#json;
		const known = materials.findIndex(({ name }) => name === color);
		if (known !== -1) return known;
		const linear = [1, 3, 5].map((at) => {
			const value = parseInt(color.slice(at, at + 2), 16) / 255;
			return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
		});
		return (
			materials.push({
				name: color,
				pbrMetallicRoughness: {
					baseColorFactor: [...linear, 1],
					metallicFactor: 0,
					roughnessFactor: 0.6
				}
			}) - 1
		);
	}

	write(path) {
		const json = { ...this.#json, buffers: [{ byteLength: this.#length }] };
		if (!json.materials.length) delete json.materials;
		const text = Buffer.from(JSON.stringify(json));
		const padded = Buffer.concat([text, Buffer.alloc(-text.length & 3, ' ')]);
		const chunk = (type, data) => {
			const head = Buffer.alloc(8);
			head.writeUInt32LE(data.length, 0);
			head.writeUInt32LE(type, 4);
			return [head, data];
		};
		const chunks = [
			...chunk(0x4e4f534a, padded),
			...chunk(0x004e4942, Buffer.concat(this.#pieces))
		];
		const head = Buffer.alloc(12);
		head.write('glTF', 0);
		head.writeUInt32LE(2, 4);
		head.writeUInt32LE(12 + chunks.reduce((sum, { length }) => sum + length, 0), 8);
		writeFileSync(path, Buffer.concat([head, ...chunks]));
	}
}

const turned = ([x, y, z]) => [x, z, -y];

/** `color "#..."` lines in a part file: one for the whole part, then one for each named feature. */
function partColors(source) {
	const colors = new Map();
	for (const [, feature, floor, color] of source.matchAll(
		/^\s*color (?:(\w+)(\.floor)? )?"(#[0-9a-f]{6})"/gim
	)) {
		colors.set(feature ?? '', { color, floorOnly: Boolean(floor) });
	}
	return colors;
}

function model(builtPath, partsFolder, out) {
	const built = readJson(builtPath);
	const main = readFileSync(join(partsFolder, 'main.asm.txt'), 'utf8');
	const glb = new Glb();
	for (const body of built.bodies) {
		const id = body.id.split('#')[1];
		const [, file] = main.match(new RegExp(`use ${id} = part\\("(.+?)"\\)`));
		const colors = partColors(readFileSync(join(partsFolder, `${file}.txt`), 'utf8'));
		const shape = built.shapes[body.shape];
		const floats = (key) => {
			const bytes = Buffer.from(shape[key], 'base64');
			return new Float32Array(new Uint8Array(bytes).buffer);
		};
		const [positions, normals] = [floats('positions'), floats('normals')];
		const indices = new Uint32Array(new Uint8Array(Buffer.from(shape.indices, 'base64')).buffer);
		const m = body.matrix;
		const place = ([x, y, z], w) =>
			turned([0, 1, 2].map((i) => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12] * w));

		const byColor = new Map();
		shape.faces.forEach((face, i) => {
			const { features = [] } = body.faces[i];
			// A pocket's floor is a flat face that looks out of the pocket, along one of the axes.
			const isFloor = face.kind === 'plane' && face.normal.some((n) => Math.abs(n) > 0.999);
			const own = features
				.map((feature) => colors.get(feature))
				.find((entry) => entry && (!entry.floorOnly || (isFloor && Math.abs(face.normal[1]) > 0.9)));
			const color = own?.color ?? body.color;
			if (!byColor.has(color)) byColor.set(color, []);
			byColor.get(color).push(...indices.subarray(face.first * 3, (face.first + face.count) * 3));
		});
		const parts = [...byColor].map(([color, used]) => {
			const renumbered = new Map();
			for (const at of used) if (!renumbered.has(at)) renumbered.set(at, renumbered.size);
			const pick = (array, w) =>
				new Float32Array(
					[...renumbered.keys()].flatMap((at) => place(array.subarray(at * 3, at * 3 + 3), w))
				);
			return {
				color,
				POSITION: pick(positions, 1),
				NORMAL: pick(normals, 0),
				index: new Uint32Array(used.map((at) => renumbered.get(at)))
			};
		});
		glb.add(id, parts, { title: body.path.at(-1) });
	}
	glb.write(out);
}

/**
 * A result file is gzipped: JSON, a zero byte, then the arrays that the JSON names, in order. Each
 * array holds 32-bit differences between neighbors, zigzag coded and split into four byte planes.
 */
function readResult(path) {
	const [, base64] = readFileSync(path, 'utf8').split(',');
	const data = gunzipSync(Buffer.from(base64, 'base64'));
	const end = data.indexOf(0);
	const header = JSON.parse(data.subarray(0, end).toString());
	const sizes = [];
	JSON.stringify(header, (_, value) => {
		if (value?.$bytes) sizes.push(value);
		return value;
	});
	let at = data.length - sizes.reduce((sum, { $bytes }) => sum + $bytes, 0);
	const starts = new Map();
	for (const entry of sizes) {
		starts.set(entry, at);
		at += entry.$bytes;
	}
	const decode = ({ step, bytes }, width) => {
		const start = starts.get(bytes);
		const count = bytes.$bytes / 4;
		const out = new Float64Array(count);
		for (let i = 0; i < count; i++) {
			let coded = 0;
			for (let plane = 0; plane < 4; plane++) {
				coded |= data[start + plane * count + i] << (8 * plane);
			}
			out[i] = ((coded >>> 1) ^ -(coded & 1)) + (i >= width ? out[i - width] : 0);
		}
		return out.map((value) => value * step);
	};
	return { header, decode };
}

function strapTests(folder, out) {
	const glb = new Glb();
	for (const file of readdirSync(folder).filter((name) => name.endsWith('.stress.txt')).sort()) {
		const name = file.replace('.stress.txt', '');
		const test = readJson(join(folder, `${name}.test.txt`));
		const { header, decode } = readResult(join(folder, file));
		const { skin, stress, peak, figures } = header.answer;
		const points = decode(skin.xyz, 3);
		const position = new Float32Array(points.length);
		for (let i = 0; i < points.length; i += 3) position.set(turned(points.subarray(i, i + 3)), i);
		const safety = figures.find((figure) => figure.name === 'Safety factor').value;
		glb.add(
			name,
			[
				{
					POSITION: position,
					_STRESS: new Float32Array(decode(stress, 1)),
					index: new Uint32Array(decode(skin.tri, 1))
				}
			],
			{
				title: test.title,
				/** MPa */
				peak,
				/** How many times the pull would have to grow for the peak to reach the plastic's strength. */
				safety,
				pulls: test.forces.map(({ through, force }) => ({
					at: turned(through.map(parseFloat)),
					newtons: turned(force.map((value) => parseFloat(value)))
				}))
			}
		);
	}
	glb.write(out);
}

/** The studio model packs its points as small whole numbers, with baked shading beside each normal. */
function studio(script, out) {
	const source = readFileSync(script, 'utf8');
	const parts = JSON.parse(source.match(/export const parts=(\[.*?\]);/s)[1]);
	const bytes = Buffer.from(source.match(/export const mesh="([^"]+)"/)[1], 'base64');
	const { buffer } = new Uint8Array(bytes);
	const glb = new Glb();
	for (const { name, nv: count, ni, p, n, u, i } of parts) {
		const points = new Int16Array(buffer, p, count * 3);
		const directions = new Int8Array(buffer, n, count * 4);
		const position = new Float32Array(count * 3);
		const normal = new Float32Array(count * 3);
		const shade = new Float32Array(count);
		for (let at = 0; at < count; at++) {
			const point = points.subarray(at * 3, at * 3 + 3);
			const [x, y, z, light] = directions.subarray(at * 4, at * 4 + 4);
			const length = Math.hypot(x, y, z) || 1;
			position.set(turned([...point].map((value) => value / 400)), at * 3);
			normal.set(turned([x / length, y / length, z / length]), at * 3);
			shade[at] = light / 127;
		}
		const piece = { POSITION: position, NORMAL: normal, _SHADE: shade };
		if (/under|strap/.test(name)) piece.TEXCOORD_0 = new Float32Array(buffer, u, count * 2);
		glb.add(name, [{ ...piece, index: new Uint32Array(buffer, i, ni) }]);
	}
	glb.write(out);
}

const [, , command, ...paths] = process.argv;
if (command === 'model') model(...paths);
else if (command === 'strap-tests') strapTests(...paths);
else if (command === 'studio') studio(...paths);
else throw new Error('Say what to convert: model, strap-tests or studio');
