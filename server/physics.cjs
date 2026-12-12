'use strict';
// Both runtimes load the same world implementation.
const fs = require('node:fs');
module.exports = require(fs.existsSync(__dirname+'/physics-core.js')?'./physics-core.js':'../html/physics-core.js');
