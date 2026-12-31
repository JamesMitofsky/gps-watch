import type { Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function loadParts(url: string) {
	const { scene } = await new GLTFLoader().loadAsync(url);
	return (name: string): Object3D => {
		const part = scene.getObjectByName(name);
		if (!part) throw new Error(`${url} has no part called ${name}`);
		return part;
	};
}
