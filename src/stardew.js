/* SPDX-License-Identifier: GPL-3.0-or-later */

import { Builder, Parser } from "xml2js";

/**
 * @typedef {{
 * name:string
 * save:string
 * save_game_info:string
 * save_old:string
 * save_game_info_old:string,
 * players:string[],
 * host_name:string,
 * save_xml: {},
 * save_game_info_xml: {}
 * }} StardewSave
 */

const PARSER_OPTIONS = {
    async: false,
    trim: false,
    preserveChildrenOrder: true,
    includeWhiteChars: true,
};

export async function ParseSave(save_files) {
    const { name, save, save_game_info, save_old, save_game_info_old } = save_files;
    /**
     * @type {StardewSave}
     */
    const res = {
        name,
        save,
        save_game_info,
        save_old,
        save_game_info_old,
    };

    const xml = await new Parser(PARSER_OPTIONS).parseStringPromise(save);

    res.save_xml = xml;
    res.save_game_info_xml = await new Parser(PARSER_OPTIONS).parseStringPromise(save_game_info);

    const host_name = xml.SaveGame.player[0].name[0];
    const players = [];
    const farmhands = xml.SaveGame.farmhands[0].Farmer;

    if (!Array.isArray(farmhands)) {
        // not multiplayer
        return "This one does not look like a multiplayer save file.";
    }

    for (const farmhand of farmhands) {
        players.push(farmhand.name[0]);
    }

    res.host_name = host_name;
    res.players = players;
    return res;
}

/**
 * 
 * @param {StardewSave} save 
 * @param {any} old_host 
 * @param {any} new_host 
 */
function DeepHostSwap(save, old_host, new_host) {
    // swap homes
    const new_host_orig_home_location = new_host.homeLocation[0];
    const new_host_orig_house_upgrade_level = new_host.houseUpgradeLevel[0];

    const old_host_orig_home_location = old_host.homeLocation[0];
    const old_host_orig_house_upgrade_level = old_host.houseUpgradeLevel[0];

    // console.log({ new_host_orig_home_location, old_host_orig_home_location })

    new_host.homeLocation[0] = old_host_orig_home_location;
    new_host.houseUpgradeLevel[0] = old_host_orig_house_upgrade_level;

    old_host.homeLocation[0] = new_host_orig_home_location;
    old_host.houseUpgradeLevel[0] = new_host_orig_house_upgrade_level;

    // swap house ownership - not needed, cabins do not have an ownership
    /*const locations = save.save_xml.SaveGame.locations[0].GameLocation;
    //console.dir(locations)

    const farm = locations.find(x => x.name[0] === "Farm");
const farm_buildings = farm.buildings[0].Building;



const new_host_orig_house= farm_buildings.find(x=> x.indoors?.[0].uniqueName[0] === new_host_orig_home_location);
const old_host_orig_house= farm_buildings.find(x=> x.indoors?.[0].uniqueName[0] === old_host_orig_home_location);

//console.log({new_host_orig_house,old_host_orig_house })
console.dir(new_host_orig_house);
*/

    // swap mail - for game progression flags
    function swap_prop(a, b, prop) {
        const tmp = a[prop];
        a[prop] = b[prop];
        b[prop] = tmp;
    }
    swap_prop(new_host, old_host, "mailbox");
    swap_prop(new_host, old_host, "mailReceived");
    swap_prop(new_host, old_host, "mailForTomorrow");

    // remove all keyboard controls, because different people can have different keyboard layouts
    const options = save.save_xml.SaveGame.options[0];

    for (const k in options) {
        const v = options[k];
        if (typeof v[0] !== "string") {
            delete options[k];
        }
    }

}

/**
 * 
 * @param {StardewSave} save 
 * @param {string} new_host 
 */
export function SwapHost(save, new_host) {
    if (!save.players.includes(new_host)) {
        throw "not a player";
    }

    const old_host_obj = save.save_xml.SaveGame.player[0];

    const farmhands = save.save_xml.SaveGame.farmhands[0].Farmer;

    const new_host_farmhand_idx = farmhands.findIndex(x => x.name[0] === new_host);

    const new_host_obj = farmhands[new_host_farmhand_idx];

    // swap them in main save file
    save.save_xml.SaveGame.player.splice(0, 1, new_host_obj);
    farmhands.splice(new_host_farmhand_idx, 1, old_host_obj);

    // do swap magic before changing the save game info file

    DeepHostSwap(save, old_host_obj, new_host_obj);

    // set new host in save game info file
    const save_game_info_old_host = save.save_game_info_xml.Farmer;
    save.save_game_info_xml.Farmer = structuredClone(new_host_obj);

    save.save_game_info_xml.Farmer["$"] = save_game_info_old_host["$"];
}
