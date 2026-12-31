import {
	Box3,
	DirectionalLight,
	Mesh,
	NeutralToneMapping,
	PMREMGenerator,
	PerspectiveCamera,
	Raycaster,
	Scene,
	Sphere,
	Spherical,
	Texture,
	Vector2,
	Vector3,
	WebGLRenderer,
	type Material,
	type Object3D
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Where the camera sits around the model, in degrees. Zero is straight in front. */
export interface View {
	around: number;
	above: number;
}

export interface Label {
	title: string;
	detail?: string;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const TURN_MS = 450;

export const setLabel = (object: Object3D, label: Label) => {
	object.userData.label = label;
	return object;
};

function labelOf(object: Object3D | null): Label | null {
	for (let at = object; at; at = at.parent) if (at.userData.label) return at.userData.label;
	return null;
}

/** Shows one model that can be turned. It only draws when something changes. */
export class Viewer {
	#renderer: WebGLRenderer;
	#scene = new Scene();
	#camera = new PerspectiveCamera(28, 1, 1, 1000);
	#controls: OrbitControls;
	#model: Object3D;
	#bounds: Sphere;
	#resizes: ResizeObserver;
	#frame = 0;
	#turn: { from: Spherical; to: Spherical; start: number } | null = null;

	constructor(container: HTMLElement, model: Object3D, view: View) {
		this.#model = model;
		this.#renderer = new WebGLRenderer({ antialias: true, alpha: true });
		const canvas = this.#renderer.domElement;
		this.#renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		// Covers the container without stretching it, so the container can still shrink.
		canvas.style.cssText = 'position:absolute;inset:0';
		container.append(canvas);

		const environment = new PMREMGenerator(this.#renderer);
		this.#scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;
		environment.dispose();
		this.#scene.environmentIntensity = 0.55;
		this.#renderer.toneMapping = NeutralToneMapping;
		// The light moves with the camera, so no side is ever in the dark.
		const light = new DirectionalLight(0xffffff, 1.3);
		light.position.set(-0.5, 0.8, 1);
		this.#camera.add(light, light.target);
		light.target.position.set(0, 0, -1);
		this.#scene.add(this.#camera, model);

		this.#bounds = new Box3().setFromObject(model).getBoundingSphere(new Sphere());
		this.#controls = new OrbitControls(this.#camera, canvas);
		this.#controls.enablePan = false;
		this.#controls.target.copy(this.#bounds.center);
		this.#controls.addEventListener('change', this.draw);
		this.#controls.addEventListener('start', () => (this.#turn = null));
		// Plain scrolling and vertical swipes move the page. Pinching, or scrolling with ⌘ or Ctrl, zooms.
		canvas.style.touchAction = 'pan-y';
		container.addEventListener('wheel', this.#keepPageScroll, { capture: true });

		this.#camera.position.setFromSpherical(this.#spherical(view)).add(this.#bounds.center);
		this.#resizes = new ResizeObserver(() => this.#fit(container));
		this.#resizes.observe(container);
	}

	draw = () => {
		this.#frame ||= requestAnimationFrame((now) => {
			this.#frame = 0;
			this.#stepTurn(now);
			this.#renderer.render(this.#scene, this.#camera);
		});
	};

	/** Call after moving parts of the model. */
	refit() {
		this.#turn = null;
		this.#keepZoom(() => new Box3().setFromObject(this.#model).getBoundingSphere(this.#bounds));
		this.draw();
	}

	lookFrom(view: View) {
		const from = new Spherical().setFromVector3(
			this.#camera.position.clone().sub(this.#bounds.center)
		);
		const to = this.#spherical(view);
		// Go the short way round.
		to.theta += Math.round((from.theta - to.theta) / (2 * Math.PI)) * 2 * Math.PI;
		this.#turn = { from, to, start: performance.now() };
		this.draw();
	}

	/** The label of whatever is under the pointer. */
	labelAt(event: PointerEvent): Label | null {
		const box = this.#renderer.domElement.getBoundingClientRect();
		const pointer = new Vector2(
			((event.clientX - box.left) / box.width) * 2 - 1,
			1 - ((event.clientY - box.top) / box.height) * 2
		);
		const ray = new Raycaster();
		ray.setFromCamera(pointer, this.#camera);
		const [hit] = ray.intersectObjects(this.#scene.children);
		return labelOf(hit?.object ?? null);
	}

	dispose() {
		cancelAnimationFrame(this.#frame);
		this.#resizes.disconnect();
		this.#controls.dispose();
		this.#scene.environment?.dispose();
		this.#scene.traverse((object) => {
			if (!(object instanceof Mesh)) return;
			object.geometry.dispose();
			for (const material of [object.material].flat() as Material[]) {
				for (const value of Object.values(material)) {
					if (value instanceof Texture) value.dispose();
				}
				material.dispose();
			}
		});
		const canvas = this.#renderer.domElement;
		canvas.parentElement?.removeEventListener('wheel', this.#keepPageScroll, { capture: true });
		canvas.remove();
		this.#renderer.dispose();
	}

	#keepPageScroll = (event: WheelEvent) => {
		if (!event.ctrlKey && !event.metaKey) event.stopPropagation();
	};

	#spherical({ around, above }: View) {
		return new Spherical(this.#distance(), radians(90 - above), radians(around));
	}

	/** Far enough back for the whole model to fit, whichever way it's turned. */
	#distance() {
		const half = radians(this.#camera.fov / 2);
		const narrowest = Math.min(half, Math.atan(Math.tan(half) * this.#camera.aspect));
		return (this.#bounds.radius * 1.02) / Math.sin(narrowest);
	}

	#fit(container: HTMLElement) {
		const { clientWidth: width, clientHeight: height } = container;
		if (!width || !height) return;
		this.#keepZoom(() => {
			this.#camera.aspect = width / height;
			this.#camera.updateProjectionMatrix();
		});
		this.#renderer.setSize(width, height);
		this.draw();
	}

	/** Moves the camera so the model still fills as much of the view after `change` as before it. */
	#keepZoom(change: () => void) {
		const away = this.#camera.position.clone().sub(this.#controls.target);
		const zoom = away.length() / this.#distance();
		change();
		const distance = this.#distance();
		this.#controls.target.copy(this.#bounds.center);
		this.#controls.minDistance = distance * 0.3;
		this.#controls.maxDistance = distance * 1.6;
		this.#camera.position.copy(away.setLength(zoom * distance).add(this.#bounds.center));
		this.#controls.update();
	}

	#stepTurn(now: number) {
		if (!this.#turn) return;
		const { from, to, start } = this.#turn;
		const progress = Math.min(Math.max(now - start, 0) / TURN_MS, 1);
		const eased = 1 - (1 - progress) ** 3;
		const mix = (a: number, b: number) => a + (b - a) * eased;
		const at = new Spherical(
			mix(from.radius, to.radius),
			mix(from.phi, to.phi),
			mix(from.theta, to.theta)
		);
		this.#camera.position.copy(new Vector3().setFromSpherical(at).add(this.#bounds.center));
		if (progress === 1) this.#turn = null;
		this.#controls.update();
		this.draw();
	}
}
