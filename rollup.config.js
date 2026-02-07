import { babel } from "@rollup/plugin-babel";
import commonjs from "@rollup/plugin-commonjs";
import nodeResolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";
import nodePolyfills from 'rollup-plugin-polyfill-node';

const ECMA = 2025;
const COPYRIGHT_COMMENT = "/* SPDX-License-Identifier: GPL-3.0-or-later */";
const PLUGINS = [
    commonjs(),
    nodeResolve(),
    nodePolyfills(),
    babel({
        babelHelpers: 'bundled',
        exclude: [/core-js/],
    }),
];

const FILES = [
  ["./src/main.js", "./build/main.js"],
];

const CONFIG = FILES.map(x => {
  return {
    input: x[0],
    output: {
      file: x[1],
      format: "iife",
      compact: true,
    },
    plugins: PLUGINS,
  };
});

export default cmd_line_args => {
  if (!cmd_line_args.config_debug) {
    PLUGINS.push(
      terser({
        maxWorkers: 4,
        ecma: ECMA,
        format: {
          ascii_only: true,
          comments: false,
          preamble: COPYRIGHT_COMMENT,
        },
        compress: {
          drop_console: ["log", "info"],
        }
      }),
    );
  }

  return CONFIG;
};
