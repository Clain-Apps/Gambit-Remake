// Makes the fighters' model files small enough to download, run by publish_fighter.py on what Blender wrote.
// Nearly all of a model is its shapes (nine physiques and the faces), which Blender writes in full precision.
// Here they are stored in fewer bits, far finer than a screen can show, and compressed.
//   node scripts/blender-fighter/shrink-fighter-models.mjs <model.glb>...
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptEncoder } from "meshoptimizer";

const FLOAT = 5126;
const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const arrayTypes = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  [FLOAT]: Float32Array,
};
// How a value from -1 to 1, or 0 to 1, is stored.
const storage = {
  signedByte: { componentType: 5120, most: 127 },
  byte: { componentType: 5121, most: 255 },
  signedShort: { componentType: 5122, most: 32767 },
  short: { componentType: 5123, most: 65535 },
};

function readGlb(path) {
  const file = readFileSync(path);
  const jsonLength = file.readUInt32LE(12);
  return {
    model: JSON.parse(file.subarray(20, 20 + jsonLength)),
    binary: file.subarray(20 + jsonLength + 8),
  };
}

function writeGlb(path, model, binary) {
  let json = Buffer.from(JSON.stringify(model));
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, " ")]);
  const header = Buffer.alloc(12);
  header.write("glTF");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + json.length + 8 + binary.length, 8);
  const chunk = (length, type) => {
    const start = Buffer.alloc(8);
    start.writeUInt32LE(length, 0);
    start.write(type, 4);
    return start;
  };
  writeFileSync(
    path,
    Buffer.concat([
      header,
      chunk(json.length, "JSON"),
      json,
      chunk(binary.length, "BIN\0"),
      binary,
    ]),
  );
}

// An accessor's values side by side, with what a sparse one leaves out filled in.
function readAccessor(model, binary, accessor) {
  const size = components[accessor.type];
  const Values = arrayTypes[accessor.componentType];
  const values = new Values(accessor.count * size);

  function read(view, offset, Type, count, width) {
    const { byteOffset = 0, byteStride = width * Type.BYTES_PER_ELEMENT } = model.bufferViews[view];
    const out = new Type(count * width);
    for (let index = 0; index < count; index++) {
      const start = byteOffset + offset + index * byteStride;
      const bytes = binary.subarray(start, start + width * Type.BYTES_PER_ELEMENT);
      new Uint8Array(out.buffer).set(bytes, index * width * Type.BYTES_PER_ELEMENT);
    }
    return out;
  }

  if (accessor.bufferView !== undefined) {
    values.set(read(accessor.bufferView, accessor.byteOffset ?? 0, Values, accessor.count, size));
  }
  if (accessor.sparse) {
    const { count, indices, values: changed } = accessor.sparse;
    const Index = arrayTypes[indices.componentType];
    const places = read(indices.bufferView, indices.byteOffset ?? 0, Index, count, 1);
    const set = read(changed.bufferView, changed.byteOffset ?? 0, Values, count, size);
    places.forEach((place, index) => {
      values.set(set.subarray(index * size, (index + 1) * size), place * size);
    });
  }
  return values;
}

// What each accessor is for, which decides how precisely it has to be kept.
function listUses(model) {
  const uses = new Map();
  for (const { primitives } of model.meshes ?? []) {
    for (const { attributes, targets = [], indices } of primitives) {
      for (const [name, accessor] of Object.entries(attributes)) uses.set(accessor, name);
      for (const target of targets) {
        for (const [name, accessor] of Object.entries(target)) uses.set(accessor, `shape ${name}`);
      }
      if (indices !== undefined) uses.set(indices, "indices");
    }
  }
  return uses;
}

function chooseStorage(use, values) {
  if (use === "NORMAL" || use === "shape NORMAL") return storage.signedByte;
  const fits = (lowest) => values.every((value) => value >= lowest && value <= 1);
  // Metres that a point moves between shapes: 0.03 mm steps, as long as nothing moves a metre.
  if (use === "shape POSITION" && fits(-1)) return storage.signedShort;
  if (use === "TEXCOORD_0" && fits(0)) return storage.short;
  if (use === "WEIGHTS_0" || use === "_FACEFLUSH") return storage.byte;
  return null;
}

function store(values, { componentType, most }) {
  const stored = new arrayTypes[componentType](values.length);
  values.forEach((value, index) => {
    stored[index] = Math.round(Math.max(-1, Math.min(1, value)) * most);
  });
  return stored;
}

// Rounding must not leave a point pulled by more or less than the whole of its bones.
function makeWeightsWhole(weights) {
  for (let start = 0; start < weights.length; start += 4) {
    const point = weights.subarray(start, start + 4);
    const total = point.reduce((sum, weight) => sum + weight, 0);
    point[point.indexOf(Math.max(...point))] += 255 - total;
  }
}

export async function shrinkModel(path) {
  await MeshoptEncoder.ready;
  const { model, binary } = readGlb(path);
  const uses = listUses(model);
  const bufferViews = [];
  const packed = [];
  let packedLength = 0;
  let unpackedLength = 0;

  function append(bytes) {
    const offset = packedLength;
    const padding = (4 - (bytes.length % 4)) % 4;
    packed.push(bytes, Buffer.alloc(padding));
    packedLength += bytes.length + padding;
    return offset;
  }

  function compress(bytes, count, stride, mode, target) {
    const squeezed =
      mode === "ATTRIBUTES"
        ? MeshoptEncoder.encodeVertexBufferLevel(bytes, count, stride, 2, 0)
        : MeshoptEncoder.encodeIndexSequence(bytes, count, stride);
    bufferViews.push({
      buffer: 1,
      byteOffset: unpackedLength,
      byteLength: count * stride,
      ...(target === 34962 && { byteStride: stride }),
      ...(target && { target }),
      extensions: {
        EXT_meshopt_compression: {
          buffer: 0,
          byteOffset: append(Buffer.from(squeezed)),
          byteLength: squeezed.length,
          byteStride: stride,
          count,
          mode,
        },
      },
    });
    unpackedLength += count * stride + ((4 - ((count * stride) % 4)) % 4);
    return bufferViews.length - 1;
  }

  const accessors = model.accessors.map((accessor, number) => {
    const use = uses.get(number);
    const size = components[accessor.type];
    let values = readAccessor(model, binary, accessor);
    const shrunk = accessor.componentType === FLOAT && use ? chooseStorage(use, values) : null;
    if (shrunk) values = store(values, shrunk);
    if (shrunk && use === "WEIGHTS_0") makeWeightsWhole(values);

    const made = {
      componentType: shrunk?.componentType ?? accessor.componentType,
      ...(shrunk ? { normalized: true } : accessor.normalized && { normalized: true }),
      count: accessor.count,
      type: accessor.type,
      ...(accessor.name && { name: accessor.name }),
    };
    if (accessor.min) {
      const column = (offset) => values.filter((_, index) => index % size === offset);
      const columns = Array.from({ length: size }, (_, offset) => column(offset));
      made.min = columns.map((shown) => shown.reduce((low, value) => Math.min(low, value)));
      made.max = columns.map((shown) => shown.reduce((high, value) => Math.max(high, value)));
    }

    if (use === "indices") {
      const bytes = new Uint8Array(values.buffer);
      const width = values.BYTES_PER_ELEMENT;
      made.bufferView = compress(bytes, accessor.count, width, "INDICES", 34963);
      return made;
    }
    // Each value of a vertex attribute starts on a multiple of four bytes.
    const width = size * values.BYTES_PER_ELEMENT;
    const stride = width + ((4 - (width % 4)) % 4);
    const bytes = new Uint8Array(accessor.count * stride);
    const source = new Uint8Array(values.buffer);
    for (let index = 0; index < accessor.count; index++) {
      bytes.set(source.subarray(index * width, (index + 1) * width), index * stride);
    }
    made.bufferView = compress(bytes, accessor.count, stride, "ATTRIBUTES", use ? 34962 : 0);
    return made;
  });

  for (const image of model.images ?? []) {
    const { byteOffset = 0, byteLength } = model.bufferViews[image.bufferView];
    const offset = append(binary.subarray(byteOffset, byteOffset + byteLength));
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength });
    image.bufferView = bufferViews.length - 1;
  }

  const extensions = ["KHR_mesh_quantization", "EXT_meshopt_compression"];
  const shrunkModel = {
    ...model,
    accessors,
    bufferViews,
    buffers: [
      { byteLength: packedLength },
      { byteLength: unpackedLength, extensions: { EXT_meshopt_compression: { fallback: true } } },
    ],
    extensionsUsed: [...new Set([...(model.extensionsUsed ?? []), ...extensions])],
    extensionsRequired: [...new Set([...(model.extensionsRequired ?? []), ...extensions])],
  };
  writeGlb(path, shrunkModel, Buffer.concat(packed));
}

for (const path of process.argv.slice(2)) await shrinkModel(path);
