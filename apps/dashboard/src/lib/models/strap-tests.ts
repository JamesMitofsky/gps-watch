import {
	BufferAttribute,
	Color,
	ConeGeometry,
	CylinderGeometry,
	Group,
	Mesh,
	MeshStandardMaterial,
	Vector3,
	type Object3D
} from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import modelUrl from '@gps-watch/hardware/models/web/strap-tests.glb?url';
import { loadParts } from './gltf.ts';

/** From no stress to the highest stress in any of the tests. */
export const RAMP = ['#d9dee3', '#f2cf63', '#e07b2e', '#a3141c'];

interface Test {
	safety: number;
	peak: number;
	pulls: { at: [number, number, number]; newtons: [number, number, number] }[];
}

function arrow({ at, newtons }: Test['pulls'][number]) {
	const material = new MeshStandardMaterial({ color: '#0b7a75', roughness: 0.6 });
	const shaft = new Mesh(new CylinderGeometry(0.35, 0.35, 7, 20), material);
	const tip = new Mesh(new ConeGeometry(1, 2.6, 24), material);
	shaft.position.y = 3.5;
	tip.position.y = 8.3;
	const group = new Group().add(shaft, tip);
	group.position.fromArray(at);
	group.quaternion.setFromUnitVectors(
		new Vector3(0, 1, 0),
		new Vector3(...newtons).normalize()
	);
	return group;
}

function paint(mesh: Mesh, highest: number) {
	const stops = RAMP.map((color) => new Color(color));
	const geometry = toCreasedNormals(mesh.geometry, Math.PI / 6);
	const stress = geometry.getAttribute('_stress');
	const colors = new Float32Array(stress.count * 3);
	const color = new Color();
	for (let i = 0; i < stress.count; i++) {
		const at = Math.min(stress.getX(i) / highest, 1) * (stops.length - 1);
		const from = Math.min(Math.floor(at), stops.length - 2);
		color.copy(stops[from]).lerp(stops[from + 1], at - from).toArray(colors, i * 3);
	}
	geometry.setAttribute('color', new BufferAttribute(colors, 3));
	mesh.geometry = geometry;
	mesh.material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
}

/** The case under each simulated pull, colored by stress. */
export async function strapTests<Name extends string>(names: readonly Name[]) {
	const part = await loadParts(modelUrl);
	const meshes = names.map((name) => part(name) as Mesh);
	const results = meshes.map((mesh) => mesh.userData as Test);
	const highest = Math.max(...results.map(({ peak }) => peak));
	const object = new Group();
	const views = new Map<Name, Object3D>();
	meshes.forEach((mesh, i) => {
		paint(mesh, highest);
		const view = new Group().add(mesh, ...results[i].pulls.map(arrow));
		views.set(names[i], view);
		object.add(view);
	});
	return {
		object,
		highest,
		safety: Object.fromEntries(names.map((name, i) => [name, results[i].safety])) as Record<
			Name,
			number
		>,
		show(shown: Name) {
			for (const [name, view] of views) view.visible = name === shown;
		}
	};
}
