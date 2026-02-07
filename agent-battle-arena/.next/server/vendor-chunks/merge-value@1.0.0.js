"use strict";
/*
 * ATTENTION: An "eval-source-map" devtool has been used.
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file with attached SourceMaps in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
exports.id = "vendor-chunks/merge-value@1.0.0";
exports.ids = ["vendor-chunks/merge-value@1.0.0"];
exports.modules = {

/***/ "(ssr)/./node_modules/.pnpm/merge-value@1.0.0/node_modules/merge-value/index.js":
/*!********************************************************************************!*\
  !*** ./node_modules/.pnpm/merge-value@1.0.0/node_modules/merge-value/index.js ***!
  \********************************************************************************/
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {

eval("\n\nvar isObject = __webpack_require__(/*! is-extendable */ \"(ssr)/./node_modules/.pnpm/is-extendable@1.0.1/node_modules/is-extendable/index.js\");\nvar merge = __webpack_require__(/*! mixin-deep */ \"(ssr)/./node_modules/.pnpm/mixin-deep@1.3.2/node_modules/mixin-deep/index.js\");\nvar get = __webpack_require__(/*! get-value */ \"(ssr)/./node_modules/.pnpm/get-value@2.0.6/node_modules/get-value/index.js\");\nvar set = __webpack_require__(/*! set-value */ \"(ssr)/./node_modules/.pnpm/set-value@2.0.1/node_modules/set-value/index.js\");\n\nmodule.exports = function mergeValue(obj, prop, value) {\n  if (!isObject(obj)) {\n    throw new TypeError('expected an object');\n  }\n\n  if (typeof prop !== 'string' || value == null) {\n    return merge.apply(null, arguments);\n  }\n\n  if (typeof value === 'string') {\n    set(obj, prop, value);\n    return obj;\n  }\n\n  var current = get(obj, prop);\n  if (isObject(value) && isObject(current)) {\n    value = merge({}, current, value);\n  }\n\n  set(obj, prop, value);\n  return obj;\n};\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHNzcikvLi9ub2RlX21vZHVsZXMvLnBucG0vbWVyZ2UtdmFsdWVAMS4wLjAvbm9kZV9tb2R1bGVzL21lcmdlLXZhbHVlL2luZGV4LmpzIiwibWFwcGluZ3MiOiJBQUFhOztBQUViLGVBQWUsbUJBQU8sQ0FBQyx5R0FBZTtBQUN0QyxZQUFZLG1CQUFPLENBQUMsZ0dBQVk7QUFDaEMsVUFBVSxtQkFBTyxDQUFDLDZGQUFXO0FBQzdCLFVBQVUsbUJBQU8sQ0FBQyw2RkFBVzs7QUFFN0I7QUFDQTtBQUNBO0FBQ0E7O0FBRUE7QUFDQTtBQUNBOztBQUVBO0FBQ0E7QUFDQTtBQUNBOztBQUVBO0FBQ0E7QUFDQSxvQkFBb0I7QUFDcEI7O0FBRUE7QUFDQTtBQUNBIiwic291cmNlcyI6WyIvVXNlcnMvYXJqYW5zdXJpL0Rlc2t0b3AvQ29kaW5nL01vbHRBcmVuYS9hZ2VudC1iYXR0bGUtYXJlbmEvbm9kZV9tb2R1bGVzLy5wbnBtL21lcmdlLXZhbHVlQDEuMC4wL25vZGVfbW9kdWxlcy9tZXJnZS12YWx1ZS9pbmRleC5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIndXNlIHN0cmljdCc7XG5cbnZhciBpc09iamVjdCA9IHJlcXVpcmUoJ2lzLWV4dGVuZGFibGUnKTtcbnZhciBtZXJnZSA9IHJlcXVpcmUoJ21peGluLWRlZXAnKTtcbnZhciBnZXQgPSByZXF1aXJlKCdnZXQtdmFsdWUnKTtcbnZhciBzZXQgPSByZXF1aXJlKCdzZXQtdmFsdWUnKTtcblxubW9kdWxlLmV4cG9ydHMgPSBmdW5jdGlvbiBtZXJnZVZhbHVlKG9iaiwgcHJvcCwgdmFsdWUpIHtcbiAgaWYgKCFpc09iamVjdChvYmopKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignZXhwZWN0ZWQgYW4gb2JqZWN0Jyk7XG4gIH1cblxuICBpZiAodHlwZW9mIHByb3AgIT09ICdzdHJpbmcnIHx8IHZhbHVlID09IG51bGwpIHtcbiAgICByZXR1cm4gbWVyZ2UuYXBwbHkobnVsbCwgYXJndW1lbnRzKTtcbiAgfVxuXG4gIGlmICh0eXBlb2YgdmFsdWUgPT09ICdzdHJpbmcnKSB7XG4gICAgc2V0KG9iaiwgcHJvcCwgdmFsdWUpO1xuICAgIHJldHVybiBvYmo7XG4gIH1cblxuICB2YXIgY3VycmVudCA9IGdldChvYmosIHByb3ApO1xuICBpZiAoaXNPYmplY3QodmFsdWUpICYmIGlzT2JqZWN0KGN1cnJlbnQpKSB7XG4gICAgdmFsdWUgPSBtZXJnZSh7fSwgY3VycmVudCwgdmFsdWUpO1xuICB9XG5cbiAgc2V0KG9iaiwgcHJvcCwgdmFsdWUpO1xuICByZXR1cm4gb2JqO1xufTtcbiJdLCJuYW1lcyI6W10sImlnbm9yZUxpc3QiOlswXSwic291cmNlUm9vdCI6IiJ9\n//# sourceURL=webpack-internal:///(ssr)/./node_modules/.pnpm/merge-value@1.0.0/node_modules/merge-value/index.js\n");

/***/ })

};
;