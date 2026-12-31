import {
	BoxGeometry,
	CanvasTexture,
	Color,
	DirectionalLight,
	DoubleSide,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	NeutralToneMapping,
	PCFShadowMap,
	PMREMGenerator,
	PerspectiveCamera,
	PlaneGeometry,
	Raycaster,
	RepeatWrapping,
	SRGBColorSpace,
	Scene,
	Spherical,
	Texture,
	Vector2,
	Vector3,
	WebGLRenderer,
	type BufferGeometry,
	type Material,
	type Object3D
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/** What the camera looks at, how far away it is, and its angles in degrees. Zero `down` is overhead. */
export interface Shot {
	at: [x: number, y: number, z: number];
	distance: number;
	around: number;
	down: number;
}

export interface Tag {
	text: string;
	at: Vector3;
	strong?: boolean;
	/** Which side of its point it sits on. Above, unless this says otherwise. */
	side?: 'below' | 'left' | 'right';
}

export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export const metal = (color: string, roughness = 0.3) =>
	new MeshStandardMaterial({ color, roughness, metalness: 0.85 });
export const matte = (color: string, roughness = 0.6) =>
	new MeshStandardMaterial({ color, roughness });

export function solid(geometry: BufferGeometry, material: Material) {
	const mesh = new Mesh(geometry, material);
	mesh.castShadow = mesh.receiveShadow = true;
	return mesh;
}

export function box(
	size: [number, number, number],
	material: Material,
	at: [number, number, number] = [0, 0, 0]
) {
	const mesh = solid(new BoxGeometry(...size), material);
	mesh.position.set(...at);
	return mesh;
}

export function drawn(
	width: number,
	height: number,
	draw: (context: CanvasRenderingContext2D) => void
) {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	draw(canvas.getContext('2d')!);
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	return texture;
}

/** A cutting mat with 5 mm squares. */
function cuttingMat() {
	const squares = drawn(1024, 1024, (context) => {
		context.fillStyle = '#245f4e';
		context.fillRect(0, 0, 1024, 1024);
		for (let i = 0; i <= 16; i++) {
			context.strokeStyle = i % 4 ? '#3b7d6a' : '#549682';
			context.lineWidth = i % 4 ? 2 : 3;
			context.strokeRect(i * 64, -10, 0, 1044);
			context.strokeRect(-10, i * 64, 1044, 0);
		}
	});
	squares.wrapS = squares.wrapT = RepeatWrapping;
	squares.repeat.set(12, 12);
	const material = new MeshStandardMaterial({ map: squares, roughness: 0.95 });
	material.envMapIntensity = 0.4;
	const mat = new Mesh(new PlaneGeometry(480, 480), material);
	mat.rotation.x = -Math.PI / 2;
	mat.receiveShadow = true;
	return mat;
}

/** A workbench where each step plays once and the camera moves by itself, until someone turns it. */
export abstract class Stage {
	protected readonly scene = new Scene();
	protected readonly mat = cuttingMat();
	#renderer = new WebGLRenderer({ antialias: true });
	#camera = new PerspectiveCamera(32, 1, 0.5, 400);
	#controls: OrbitControls;
	#container: HTMLElement;
	#tags: HTMLElement;
	#resizes: ResizeObserver;
	#frame = 0;
	#last = 0;
	#started = 0;
	#length = 1;
	#shot: Shot | null = null;
	#moving = false;
	#pressed = new Vector2();

	constructor(container: HTMLElement, onpick: (object: Object3D | null) => void) {
		this.#container = container;
		const canvas = this.#renderer.domElement;
		canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
		this.#tags = document.createElement('div');
		this.#tags.className = 'tags';
		container.append(canvas, this.#tags);

		this.#renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		this.#renderer.toneMapping = NeutralToneMapping;
		this.#renderer.shadowMap.enabled = true;
		this.#renderer.shadowMap.type = PCFShadowMap;
		this.scene.background = new Color('#2c6e5b');
		this.scene.environment = this.#softLight();
		this.scene.environmentIntensity = 0.9;
		const sun = new DirectionalLight('#fff', 2.6);
		sun.position.set(-16, 34, 14);
		sun.castShadow = true;
		sun.shadow.mapSize.set(2048, 2048);
		Object.assign(sun.shadow.camera, {
			left: -45,
			right: 45,
			top: 45,
			bottom: -45,
			near: 5,
			far: 100
		});
		sun.shadow.bias = -0.0004;
		sun.shadow.normalBias = 0.03;
		this.scene.add(sun, this.mat);

		this.#controls = new OrbitControls(this.#camera, canvas);
		this.#controls.enablePan = false;
		this.#controls.minDistance = 8;
		this.#controls.maxDistance = 260;
		this.#controls.maxPolarAngle = 1.5;
		canvas.style.touchAction = 'pan-y';
		this.#controls.addEventListener('start', () => (this.#moving = false));
		this.#controls.addEventListener('change', this.draw);
		container.addEventListener('wheel', this.#keepPageScroll, { capture: true });

		canvas.addEventListener('pointerdown', ({ clientX, clientY }) =>
			this.#pressed.set(clientX, clientY)
		);
		canvas.addEventListener('pointerup', ({ clientX, clientY }) => {
			if (this.#pressed.distanceTo(new Vector2(clientX, clientY)) > 6) return;
			const { left, top, width, height } = canvas.getBoundingClientRect();
			const ray = new Raycaster();
			ray.setFromCamera(
				new Vector2(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2),
				this.#camera
			);
			const hit = ray.intersectObjects(this.pickable(), true)[0];
			onpick(hit?.object ?? null);
		});
		this.#resizes = new ResizeObserver(() => this.#fit());
		this.#resizes.observe(container);
	}

	/** Puts everything where it belongs at this point of the step, from 0 to 1. */
	protected abstract pose(progress: number, seconds: number): boolean | void;
	protected abstract tags(): Tag[];
	protected pickable(): Object3D[] {
		return [];
	}

	play(milliseconds: number) {
		this.#length = milliseconds;
		this.#started = performance.now();
		this.draw();
	}

	look(shot: Shot) {
		const first = !this.#shot;
		this.#shot = shot;
		this.#moving = true;
		if (first) this.#aim(1);
		this.draw();
	}

	draw = () => {
		this.#frame ||= requestAnimationFrame((now) => {
			this.#frame = 0;
			const seconds = Math.min((now - this.#last) / 1000, 0.06);
			this.#last = now;
			const progress = Math.min(Math.max((now - this.#started) / this.#length, 0), 1);
			const busy = this.pose(progress, seconds);
			if (this.#moving) this.#aim(1 - Math.exp(-seconds * 7));
			this.#renderer.render(this.scene, this.#camera);
			this.#placeTags();
			if (busy || progress < 1 || this.#moving) this.draw();
		});
	};

	dispose() {
		cancelAnimationFrame(this.#frame);
		this.draw = () => {};
		this.#resizes.disconnect();
		this.#controls.dispose();
		this.#container.removeEventListener('wheel', this.#keepPageScroll, { capture: true });
		this.scene.environment?.dispose();
		this.scene.traverse((object) => {
			if (!(object instanceof Mesh)) return;
			object.geometry.dispose();
			for (const material of [object.material].flat() as Material[]) {
				for (const value of Object.values(material)) {
					if (value instanceof Texture) value.dispose();
				}
				material.dispose();
			}
		});
		this.#renderer.domElement.remove();
		this.#tags.remove();
		this.#renderer.dispose();
	}

	#keepPageScroll = (event: WheelEvent) => {
		if (!event.ctrlKey && !event.metaKey) event.stopPropagation();
	};

	#aim(amount: number) {
		const { at, distance, around, down } = this.#shot!;
		const { target } = this.#controls;
		const from = new Spherical().setFromVector3(this.#camera.position.clone().sub(target));
		const to = new Spherical(
			distance * Math.max(1, 1.5 / this.#camera.aspect),
			(down * Math.PI) / 180,
			(around * Math.PI) / 180
		);
		let turn = to.theta - from.theta;
		turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
		const goal = new Vector3(...at);
		this.#moving =
			amount < 1 &&
			Math.abs(to.radius - from.radius) / to.radius +
				Math.abs(turn) +
				Math.abs(to.phi - from.phi) +
				goal.distanceTo(target) / to.radius >
				0.002;
		target.lerp(goal, amount);
		from.set(
			from.radius + (to.radius - from.radius) * amount,
			from.phi + (to.phi - from.phi) * amount,
			from.theta + turn * amount
		);
		this.#camera.position.setFromSpherical(from.makeSafe()).add(target);
		this.#camera.lookAt(target);
	}

	#fit() {
		const { clientWidth: width, clientHeight: height } = this.#container;
		if (!width || !height) return;
		this.#renderer.setSize(width, height, false);
		this.#camera.aspect = width / height;
		this.#camera.updateProjectionMatrix();
		if (this.#shot) this.#aim(1);
		this.draw();
	}

	#placeTags() {
		const tags = this.tags();
		const { clientWidth: width, clientHeight: height } = this.#container;
		this.#tags.classList.toggle('many', tags.length > 9);
		while (this.#tags.children.length < tags.length) {
			this.#tags.append(document.createElement('span'));
		}
		[...this.#tags.children].forEach((element, i) => {
			const span = element as HTMLElement;
			const tag = tags[i];
			span.hidden = !tag;
			if (!tag) return;
			const { x, y } = tag.at.project(this.#camera);
			span.textContent = tag.text;
			span.classList.toggle('strong', Boolean(tag.strong));
			const [left, up] = { above: [50, 100], below: [50, 0], left: [115, 50], right: [-15, 50] }[
				tag.side ?? 'above'
			];
			span.style.translate = `calc(${((x + 1) / 2) * width}px - ${left}%) calc(${((1 - y) / 2) * height}px - ${up}%)`;
		});
	}

	#softLight() {
		const room = new Scene();
		room.background = new Color('#7d92a4');
		const panels: [at: [number, number, number], size: [number, number], color: string][] = [
			[[0, 30, 0], [30, 30], '#ffffff'],
			[[-30, 14, 10], [16, 20], '#e6f0fa'],
			[[26, 10, -22], [20, 16], '#fff1dd']
		];
		for (const [at, size, color] of panels) {
			const panel = new Mesh(
				new PlaneGeometry(...size),
				new MeshBasicMaterial({ color, side: DoubleSide })
			);
			panel.position.set(...at);
			panel.lookAt(0, 0, 0);
			room.add(panel);
		}
		const generator = new PMREMGenerator(this.#renderer);
		const { texture } = generator.fromScene(room, 0.03);
		generator.dispose();
		return texture;
	}
}
