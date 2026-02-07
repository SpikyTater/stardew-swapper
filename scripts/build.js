import { copyFileSync, mkdirSync, existsSync } from "node:fs";

if (!existsSync("build/")) {
    mkdirSync("build/");
}

copyFileSync("src/index.html", "build/index.html");
