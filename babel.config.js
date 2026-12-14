// Used by babel-jest to turn the ES module dependencies of sanitize-html into
// CommonJS for the tests. The project code itself is plain CommonJS.
module.exports = {
  presets: [["@babel/preset-env", { targets: { node: "current" } }]],
};
