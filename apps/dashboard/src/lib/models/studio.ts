import {
	AdditiveBlending,
	BackSide,
	Color,
	DirectionalLight,
	DoubleSide,
	Mesh,
	MeshBasicMaterial,
	MeshPhysicalMaterial,
	NoToneMapping,
	PCFShadowMap,
	PMREMGenerator,
	PerspectiveCamera,
	PlaneGeometry,
	RepeatWrapping,
	SRGBColorSpace,
	Scene,
	ShaderMaterial,
	SphereGeometry,
	Texture,
	TextureLoader,
	Vector2,
	WebGLRenderer,
	type MeshPhysicalMaterialParameters
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import faceUrl from '@gps-watch/hardware/studio/web/face.png?url';
import shadowUrl from '@gps-watch/hardware/studio/web/shadow.png?url';
import modelUrl from '@gps-watch/hardware/studio/web/studio.glb?url';
import weaveUrl from '@gps-watch/hardware/studio/web/weave_c.jpg?url';
import yarnUrl from '@gps-watch/hardware/studio/web/weave_n.png?url';
import { loadParts } from './gltf.ts';

export interface Look {
	case: string;
	band: string;
}

const GROUND = -32;

/** A dark room with five soft boxes, seen only in reflections. */
function studioLight(renderer: WebGLRenderer): Texture {
	const room = new Scene();
	const walls = new ShaderMaterial({
		side: BackSide,
		vertexShader: `varying vec3 way;
			void main() {
				way = normalize(position);
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}`,
		fragmentShader: `varying vec3 way;
			void main() {
				gl_FragColor = vec4(vec3(mix(0.2, 0.12, smoothstep(-0.5, 0.9, way.y))), 1.0);
			}`
	});
	room.add(new Mesh(new SphereGeometry(900, 48, 24), walls));
	const boxes = [
		{ at: [-420, 560, 60], size: [300, 300], brightness: 2.6 },
		{ at: [520, 260, -300], size: [46, 620], brightness: 9 },
		{ at: [-120, 430, -520], size: [620, 70], brightness: 7 },
		{ at: [80, 200, 620], size: [420, 160], brightness: 1.1 },
		{ at: [-560, 60, -60], size: [40, 420], brightness: 5 }
	];
	for (const { at, size, brightness } of boxes) {
		const color = new Color().setScalar(brightness);
		const box = new Mesh(
			new PlaneGeometry(size[0], size[1]),
			new MeshBasicMaterial({ color, side: DoubleSide })
		);
		box.position.fromArray(at);
		box.lookAt(0, 0, 0);
		room.add(box);
	}
	const generator = new PMREMGenerator(renderer);
	const { texture } = generator.fromScene(room, 0.004, 1, 2000);
	generator.dispose();
	return texture;
}

/** Shading baked into the model, because soft light can't reach into the gaps. */
function shaded(parameters: MeshPhysicalMaterialParameters) {
	const material = new MeshPhysicalMaterial(parameters);
	material.onBeforeCompile = (shader) => {
		shader.vertexShader = `attribute float _shade;
			varying float vShade;
			${shader.vertexShader.replace(
				'#include <begin_vertex>',
				'#include <begin_vertex>\nvShade = _shade;'
			)}`;
		shader.fragmentShader = `varying float vShade;
			${shader.fragmentShader.replace(
				'#include <aomap_fragment>',
				`float shade = clamp(vShade, 0.0, 1.0);
				reflectedLight.indirectDiffuse *= shade;
				reflectedLight.indirectSpecular *= mix(shade, 1.0, 0.25);
				#ifdef USE_CLEARCOAT
					clearcoatSpecularIndirect *= mix(shade, 1.0, 0.4);
				#endif`
			)}`;
	};
	return material;
}

/** The watch on its band, turning slowly until someone drags it. */
export class Studio {
	#renderer = new WebGLRenderer({ antialias: true, alpha: true });
	#scene = new Scene();
	#camera = new PerspectiveCamera(20, 1, 10, 2000);
	#controls: OrbitControls;
	#resizes: ResizeObserver;
	#paints: { material: MeshPhysicalMaterial; of: keyof Look }[] = [];
	#colors: Record<keyof Look, Color>;
	#distance = 0;
	#rest?: ReturnType<typeof setTimeout>;
	#last = 0;

	private constructor(container: HTMLElement, look: Look) {
		this.#colors = { case: new Color(look.case), band: new Color(look.band) };
		const canvas = this.#renderer.domElement;
		canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
		this.#renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		this.#renderer.toneMapping = NoToneMapping;
		this.#renderer.shadowMap.enabled = true;
		this.#renderer.shadowMap.type = PCFShadowMap;
		this.#scene.environment = studioLight(this.#renderer);

		const sun = new DirectionalLight('#fff', 2.55);
		sun.position.set(-150, 220, 90);
		sun.castShadow = true;
		Object.assign(sun.shadow.camera, {
			left: -50,
			right: 50,
			top: 50,
			bottom: -50,
			near: 100,
			far: 480
		});
		sun.shadow.mapSize.set(2048, 2048);
		sun.shadow.radius = 7;
		sun.shadow.normalBias = 0.12;
		sun.shadow.bias = -0.0004;
		this.#scene.add(sun);

		this.#controls = new OrbitControls(this.#camera, canvas);
		Object.assign(this.#controls, {
			enableDamping: true,
			dampingFactor: 0.06,
			enablePan: false,
			enableZoom: false,
			minPolarAngle: 0.35,
			maxPolarAngle: 1.52,
			rotateSpeed: 0.8,
			autoRotate: true,
			autoRotateSpeed: -0.7
		});
		canvas.style.touchAction = 'pan-y';
		this.#controls.addEventListener('start', () => {
			this.#controls.autoRotate = false;
			clearTimeout(this.#rest);
		});
		this.#controls.addEventListener('end', () => {
			this.#rest = setTimeout(() => (this.#controls.autoRotate = true), 6000);
		});
		this.#resizes = new ResizeObserver(() => this.#fit(container));
	}

	static async open(container: HTMLElement, look: Look) {
		const loader = new TextureLoader();
		const [part, face, shadow, weave, yarn] = await Promise.all([
			loadParts(modelUrl),
			...[faceUrl, shadowUrl, weaveUrl, yarnUrl].map((url) => loader.loadAsync(url))
		]);
		const studio = new Studio(container, look);
		studio.#build(part, { face, shadow, weave, yarn });
		container.append(studio.#renderer.domElement);
		studio.#resizes.observe(container);
		studio.#renderer.setAnimationLoop(studio.#draw);
		return studio;
	}

	/** The colors ease from one look to the next. */
	wear(look: Look) {
		this.#colors.case.set(look.case);
		this.#colors.band.set(look.band);
	}

	dispose() {
		clearTimeout(this.#rest);
		this.#renderer.setAnimationLoop(null);
		this.#resizes.disconnect();
		this.#controls.dispose();
		this.#scene.environment?.dispose();
		this.#scene.traverse((object) => {
			if (!(object instanceof Mesh)) return;
			object.geometry.dispose();
			for (const value of Object.values(object.material)) {
				if (value instanceof Texture) value.dispose();
			}
			object.material.dispose();
		});
		this.#renderer.domElement.remove();
		this.#renderer.dispose();
	}

	#build(
		part: Awaited<ReturnType<typeof loadParts>>,
		{ face, shadow, weave, yarn }: Record<'face' | 'shadow' | 'weave' | 'yarn', Texture>
	) {
		face.colorSpace = weave.colorSpace = SRGBColorSpace;
		weave.wrapS = weave.wrapT = yarn.wrapS = yarn.wrapT = RepeatWrapping;
		// The model's own picture coordinates run up from the bottom, as three.js loads images.
		for (const texture of [face, weave, yarn]) {
			texture.anisotropy = this.#renderer.capabilities.getMaxAnisotropy();
		}
		const plastic = shaded({ roughness: 0.42, specularIntensity: 0.8 });
		const edge = shaded({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
		const cloth = shaded({
			map: weave,
			normalMap: yarn,
			normalScale: new Vector2(1.1, 1.1),
			roughness: 0.95,
			specularIntensity: 0.15,
			sheen: 0.25,
			sheenRoughness: 0.4,
			sheenColor: new Color('#fff')
		});
		const thread = shaded({ roughness: 0.85, specularIntensity: 0.2 });
		const gold = shaded({ color: '#ecc478', roughness: 0.36, metalness: 1 });
		const materials = {
			case: plastic,
			edge,
			strap_short: cloth,
			strap_long: cloth,
			st1: thread,
			st2: thread,
			st3: thread,
			back: shaded({ color: '#141619', roughness: 0.45 }),
			contacts: gold,
			symbol: gold,
			bars: shaded({ color: '#c6c8cc', roughness: 0.22, metalness: 1 }),
			under: shaded({ map: face, roughness: 0.8, specularIntensity: 0.1 }),
			// Only adds its reflection, so the picture sits visibly beneath it.
			glass: shaded({
				color: '#000',
				roughness: 0.05,
				specularIntensity: 0.55,
				transparent: true,
				blending: AdditiveBlending,
				depthWrite: false
			})
		};
		for (const [name, material] of Object.entries(materials)) {
			const mesh = part(name) as Mesh;
			mesh.material = material;
			mesh.castShadow = name !== 'glass';
			mesh.receiveShadow = true;
			this.#scene.add(mesh);
		}
		this.#paints = [
			{ material: plastic, of: 'case' },
			{ material: edge, of: 'case' },
			{ material: cloth, of: 'band' },
			{ material: thread, of: 'band' }
		];
		this.#paint(1);

		const floor = new Mesh(
			new PlaneGeometry(220, 220),
			new MeshBasicMaterial({
				color: '#101211',
				alphaMap: shadow,
				transparent: true,
				depthWrite: false
			})
		);
		floor.rotation.x = -Math.PI / 2;
		floor.position.y = GROUND;
		this.#scene.add(floor);
	}

	#paint(amount: number) {
		for (const { material, of } of this.#paints) material.color.lerp(this.#colors[of], amount);
	}

	#draw = (now: number) => {
		const seconds = Math.min((now - this.#last) / 1000, 0.1);
		this.#last = now;
		this.#paint(1 - Math.exp(-seconds * 6));
		this.#controls.update(seconds);
		this.#renderer.render(this.#scene, this.#camera);
	};

	#fit({ clientWidth: width, clientHeight: height }: HTMLElement) {
		if (!width || !height) return;
		this.#renderer.setSize(width, height, false);
		this.#camera.aspect = width / height;
		this.#camera.updateProjectionMatrix();
		const slope = Math.tan((this.#camera.fov * Math.PI) / 360);
		const distance = Math.max(48 / slope, 40 / (slope * this.#camera.aspect));
		if (this.#distance) this.#camera.position.multiplyScalar(distance / this.#distance);
		else this.#camera.position.setFromSphericalCoords(distance, 1.33, 0.56);
		this.#distance = distance;
	}
}
