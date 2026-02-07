/* SPDX-License-Identifier: GPL-3.0-or-later */

import { readdirSync } from "node:fs";
import { expect, test } from "vitest";

readdirSync("test_files/").forEach(str => {
    const save_file_path = `test_files/${str}/`;
    const inner_files = readdirSync(save_file_path);
    const o = {};

    test(`validate save directory '${str}'`, () => {
        expect(inner_files.includes(str)).toBeTruthy();
        expect(inner_files.includes(`${str}_old`)).toBeTruthy();
        expect(inner_files.includes("SaveGameInfo")).toBeTruthy();
        expect(inner_files.includes("SaveGameInfo_old")).toBeTruthy();
        expect(inner_files.length).toBe(4);
    });
});
