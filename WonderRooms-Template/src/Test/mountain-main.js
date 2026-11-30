import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import GUI from "three/addons/libs/lil-gui.module.min.js";
import Mountain from "./Mountain.js";
import ProceduralHeightSource from "./terrain/ProceduralHeightSource.js";

const source = new ProceduralHeightSource();
const sourceParams = {
  seed: 1,
  resolution: 257,
  cellSize: 20,
  octaves: 5,
  lacunarity: 2,
  gain: 0.5,
  ridged: 0.5,
  peakHeight: 1800,
  falloff: 0.85,
};
const meshParams = { segments: 256, heightScale: 1, wireframe: false, flatShading: false };
const mountain = new Mountain({
  heightField: generateHeightField(),
  segmentsX: meshParams.segments,
  segmentsZ: meshParams.segments,
  heightScale: meshParams.heightScale,
  wireframe: meshParams.wireframe,
  flatShading: meshParams.flatShading,
});

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdddddd);
scene.add(mountain.group);

const camera = new THREE.PerspectiveCamera(45, 1, 5, 60000);
camera.position.set(5500, 3500, 5500);

const renderer = new THREE.WebGLRenderer({ antialias: true });
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.01;
controls.target.set(0, mountain.maxElevation * 0.3, 0);
controls.update();

scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 1.4));
const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(-4500, 2400, 3000);
scene.add(sunlight);

let grid;
let gridSize;
const info = {
  width: 0,
  depth: 0,
  minElevation: 0,
  maxElevation: 0,
  vertexCount: 0,
};
syncView();

const gui = new GUI({ title: "Mountain" });
const sourceFolder = gui.addFolder("Source");
const seedController = sourceFolder.add(sourceParams, "seed").min(0).step(1)
  .onFinishChange(regenerate);
sourceFolder.add(sourceParams, "resolution", 65, 1025, 1)
  .name("Data resolution").onFinishChange(regenerate);
sourceFolder.add(sourceParams, "cellSize", 5, 40, 1).name("Cell size (m)").onFinishChange(regenerate);
sourceFolder.add(sourceParams, "octaves", 1, 16, 1).onFinishChange(regenerate);
sourceFolder.add(sourceParams, "lacunarity", 1, 4, 0.01).onFinishChange(regenerate);
sourceFolder.add(sourceParams, "gain", 0, 1, 0.01).onFinishChange(regenerate);
sourceFolder.add(sourceParams, "ridged", 0, 1, 0.01).onFinishChange(regenerate);
sourceFolder.add(sourceParams, "peakHeight", 0, 5000, 1).onFinishChange(regenerate);
sourceFolder.add(sourceParams, "falloff", 0, 1, 0.01).onFinishChange(regenerate);
sourceFolder.add({ randomizeSeed }, "randomizeSeed").name("Randomize seed");

const meshFolder = gui.addFolder("Mesh");
meshFolder.add(meshParams, "segments", 16, 1024, 1).onChange(setSegments);
meshFolder.add(meshParams, "heightScale", 0.5, 5, 0.01).onChange(setHeightScale);
meshFolder.add(meshParams, "wireframe").onChange(setWireframe);
meshFolder.add(meshParams, "flatShading").onChange(setFlatShading);

const infoFolder = gui.addFolder("Info");
infoFolder.add(info, "width").name("Width (m)").disable().listen();
infoFolder.add(info, "depth").name("Depth (m)").disable().listen();
infoFolder.add(info, "minElevation").name("Min elevation (m)").decimals(2).disable().listen();
infoFolder.add(info, "maxElevation").name("Max elevation (m)").decimals(2).disable().listen();
infoFolder.add(info, "vertexCount").name("Vertex count").disable().listen();

gui.addFolder("Export").add({ downloadGLB }, "downloadGLB").name("Download GLB");

function generateHeightField() {
  const { resolution, ...params } = sourceParams;
  return source.generate({ ...params, cols: resolution, rows: resolution });
}

function regenerate() {
  mountain.setHeightField(generateHeightField());
  syncView();
}

function randomizeSeed() {
  sourceParams.seed = Math.floor(Math.random() * 0x100000000);
  seedController.updateDisplay();
  regenerate();
}

function setSegments(segments) {
  mountain.setResolution(segments, segments);
  syncView();
}

function setHeightScale(heightScale) {
  mountain.setHeightScale(heightScale);
}

function setWireframe(wireframe) {
  mountain.setWireframe(wireframe);
}

function setFlatShading(flatShading) {
  mountain.setFlatShading(flatShading);
}

function syncView() {
  info.width = mountain.widthMeters;
  info.depth = mountain.depthMeters;
  info.minElevation = mountain.minElevation;
  info.maxElevation = mountain.maxElevation;
  info.vertexCount = mountain.mesh.geometry.getAttribute("position").count;

  if (gridSize !== info.width) {
    disposeGrid();
    gridSize = info.width;
    grid = new THREE.GridHelper(gridSize, 16, 0x888888, 0xaaaaaa);
    scene.add(grid);
  }
}

function disposeGrid() {
  if (grid) {
    grid.removeFromParent();
    grid.dispose();
  }
}

async function downloadGLB() {
  const seed = sourceParams.seed;

  try {
    const blob = await mountain.exportGLB();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mountain-seed${seed}.glb`;
    try {
      link.click();
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 0);
    }
  } catch (error) {
    console.error("Mountain GLB export failed", error);
  }
}

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function render() {
  controls.update();
  renderer.render(scene, camera);
}

function dispose() {
  renderer.setAnimationLoop(null);
  window.removeEventListener("resize", resize);
  controls.dispose();
  gui.destroy();
  mountain.dispose();
  disposeGrid();
  renderer.dispose();
  renderer.domElement.remove();
}

resize();
window.addEventListener("resize", resize);
renderer.setAnimationLoop(render);

if (import.meta.hot) {
  import.meta.hot.accept();
  import.meta.hot.dispose(dispose);
}
