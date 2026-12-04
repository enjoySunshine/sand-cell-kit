const Module = require("module")
const path = require("path")

const root = path.resolve(__dirname, "..")
const mapped = {
  "@jscad/modeling": path.join(root, "packages/modeling"),
  "@jscad/array-utils": path.join(root, "packages/utils/array-utils"),
  "@jscad/io-utils": path.join(root, "packages/io/io-utils"),
  "saxes": path.join(root, "script/node_modules/saxes")
}
const resolveFilename = Module._resolveFilename
Module._resolveFilename = function (request, parent, isMain, options) {
  if (Object.prototype.hasOwnProperty.call(mapped, request)) {
    return resolveFilename.call(this, mapped[request], parent, isMain, options)
  }
  return resolveFilename.call(this, request, parent, isMain, options)
}

const deserialize = require("../packages/io/x3d-deserializer").deserialize
const modeling = require("../packages/modeling")
const area = modeling.measurements.measureArea
const box = modeling.measurements.measureBoundingBox
const vol = modeling.measurements.measureVolume

const wrap = (inner) => `<X3D><Scene><Shape>${inner}</Shape></Scene></X3D>`
const grid = (dimx, dimz, heights, colors, per) => {
  const perAttr = per == null ? "" : ` colorPerVertex="${per}"`
  const color = colors ? `<Color color="${colors}"/>` : ""
  return wrap(`<ElevationGrid xDimension="${dimx}" zDimension="${dimz}" xSpacing="1" zSpacing="1" height="${heights}"${perAttr}>${color}</ElevationGrid>`)
}

const cases = [
  ["平坡", grid(2, 2, "0 0 0 1", null, null)],
  ["坡顶", grid(2, 2, "0 0 0 1", "1 0 0 0 1 0 0 0 1 1 1 1", "true")],
  ["缺省", grid(2, 2, "0 0 0 1", "1 0 0 0 1 0 0 0 1 1 1 1", null)],
  ["整格", grid(2, 2, "0 0 0 1", "1 0 0", "false")],
  ["两格", grid(3, 2, "0 0 0 0 0 1", "1 0 0 0 0 1", "false")],
  ["散片", wrap(`<TriangleSet colorPerVertex="false"><Coordinate point="0 0 0 1 0 0 0 1 0 1 0 0 1 1 0 0 1 0"/><Color color="1 0 0 0 0 1"/></TriangleSet>`)],
  ["散顶", wrap(`<TriangleSet colorPerVertex="true"><Coordinate point="0 0 0 1 0 0 0 1 0 1 0 0 1 1 0 0 1 0"/><Color color="1 0 0 0 1 0 0 0 1 1 0 0 0 1 0 0 0 1"/></TriangleSet>`)],
  ["索引", wrap(`<IndexedFaceSet colorPerVertex="false" coordIndex="0 1 2 -1 1 3 2 -1"><Coordinate point="0 0 0 1 0 0 0 1 0 1 1 0"/><Color color="1 0 0 0 0 1"/></IndexedFaceSet>`)]
]

for (const [name, src] of cases) {
  const list = [].concat(deserialize({ output: "geometry" }, src)).flat().filter((g) => g)
  for (const geometry of list) {
    const paints = (geometry.polygons || []).map((polygon) => polygon.color ? JSON.stringify(polygon.color) : "无")
    console.log(name, vol(geometry), area(geometry), JSON.stringify(box(geometry)), paints.join(" "))
  }
}
