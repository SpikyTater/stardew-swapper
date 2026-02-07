/* SPDX-License-Identifier: GPL-3.0-or-later */

import { readFileSync, existsSync, readdirSync } from "node:fs";

export function LoadTestSave(name) {
    const path = `test_files/${name}`;

    if (!existsSync(path)) {
        throw "save does not exist";
    }

    return {
        name,
        save: readFileSync(`test_files/${name}/${name}`, "utf8"),
        save_old: readFileSync(`test_files/${name}/${name}_old`, "utf8"),
        save_game_info: readFileSync(`test_files/${name}/SaveGameInfo`, "utf8"),
        save_game_info_old: readFileSync(`test_files/${name}/SaveGameInfo_old`, "utf8")
    };
}

export function LoadAllTestSaves() {
    return readdirSync("test_files/").map(LoadTestSave);
}
