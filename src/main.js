/* SPDX-License-Identifier: GPL-3.0-or-later */

import { Builder } from "xml2js";
import { ParseSave, SwapHost } from "./stardew.js";
import JSZip from "jszip";

function f() {
    const file_loader = document.getElementById("file-loader"), info = document.getElementById("info"), players = document.getElementById("players"), btn = document.getElementById("btn");

    let files = {};
    let dir_name = null;
    let stardew_save = null;

    function reset(do_not_reset_loader) {
        if (!do_not_reset_loader) {
            file_loader.value = null;
        }
        files = {};
        dir_name = null;
        players.innerHTML = '<option value="">Choose a player</option>';
        players.value = "";
    }

    async function ParseLoadedData() {
        const unparsed = {
            name: dir_name,
            save: files[dir_name].str,
            save_old: files[`${dir_name}_old`].str,
            save_game_info: files["SaveGameInfo"].str,
            save_game_info_old: files["SaveGameInfo_old"].str,
        };
        stardew_save = await ParseSave(unparsed);

        if (typeof stardew_save === "string") {
            info.textContent = stardew_save;
            reset();
            return;
        }

        for (const player of stardew_save.players) {
            const e = document.createElement("option");
            e.textContent = player;
            e.value = player;
            players.append(e);
        }
    }

    function OnFileLoaderChange(event) {
        /**
         * @type {HTMLInputElement}
         */
        reset(true);
        const t = event.target;
        const promises = [];
        info.textContent = "";

        if (t.files.length > 4) {
            info.textContent = "There are too many files in this directory for it to be a Stardew Valley save directory.";
            reset();
            return;
        }

        for (const file of t.files) {
            const o = {};
            const spl = file.webkitRelativePath.split("/");
            files[spl.slice(1).join("/")] = o;
            const d = spl[0].trim();

            if (!dir_name) {
                dir_name = d;
            } else {
                if (dir_name !== d) {
                    info.textContent = "Stardew Valley save directory do not contain subdirectories.";
                    reset();
                    return;
                }
            }

            const p = new Promise(resolve => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    let s = e.target.result;
                    s = s.trim();
                    o.str = "\ufeff" + s;
                    resolve(true);
                };
                reader.onerror = () => {
                    resolve(false);
                };
                reader.readAsText(file);
            });

            promises.push(p);
        }

        Promise.all(promises).then(values => {
            if (values.every(Boolean)) {
                // success
                ParseLoadedData();
            } else {
                // failure
                info.textContent = "Something went wrong! Please contact the developer."
                reset();
            }
        });
    }

    // should not matter since JS is single threaded, but I have no idea if the other modules use workers
    let is_workin = false;

    function OnClick() {
        const new_host = players.value;
        if (!stardew_save || !dir_name || new_host === "" || is_workin) return;
        is_workin = true;
        try {
            const clone = structuredClone(stardew_save);
            SwapHost(clone, new_host);

            const builder = new Builder({
                renderOpts: { pretty: false },
                xmldec: { 'version': '1.0', 'encoding': 'utf-8' },
            });

            const save = "\ufeff" + builder.buildObject(clone.save_xml);
            const save_game_info = "\ufeff" + builder.buildObject(clone.save_game_info_xml);

            const zip = new JSZip();
            const dir = zip.folder(dir_name);

            dir.file(dir_name, save);
            dir.file(`${dir_name}_old`, save);
            dir.file("SaveGameInfo", save_game_info);
            dir.file("SaveGameInfo_old", save_game_info);

            zip.generateAsync({ type: "blob" }).then(function (blob) {
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `${dir_name}.zip`;
                a.click();
                URL.revokeObjectURL(url);
            });
        } catch (e) {
            info.textContent = e.message;
        }
        is_workin = false;
    }

    file_loader.addEventListener("change", OnFileLoaderChange);

    btn.addEventListener("click", OnClick, { passive: true });
}

if ("loading" === document.readyState) {
    window.addEventListener("DOMContentLoaded", f, { once: true, passive: true });
} else {
    f();
}
