import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { gambitAssets } from "@/client/asset-preloading/gambit-assets";

function readClientFiles(pattern: string): { file: string; text: string }[] {
  return globSync(pattern).map((file) => ({ file, text: readFileSync(file, "utf8") }));
}

it("registers every picture for downloading ahead of time", async () => {
  const register = vi.spyOn(gambitAssets, "register");
  await import("@/client/ui/gambit");
  // Sounds are registered too.
  const registeredNames = register.mock.calls.flatMap(
    // The 3D model's textures are served from public, so they are not among these files.
    ([{ key }]) =>
      key.startsWith("/fighter-model/")
        ? []
        : (decodeURIComponent(key).match(/([\w-]+)\.webp/)?.[1] ?? []),
  );
  const fileNames = globSync("src/client/**/*.{webp,png,jpg,jpeg,avif,gif}").map(
    (file) => path.parse(file).name,
  );
  expect(registeredNames.toSorted()).toEqual(fileNames.toSorted());
});

it("shows pictures only in the way the preloader knows about", () => {
  const nextImageUsers = readClientFiles("src/client/**/*.{ts,tsx}").filter(({ text }) =>
    /import (?!type)[^;]*from "next\/image"/.test(text),
  );
  expect(nextImageUsers.map(({ file }) => path.basename(file))).toEqual(["game-image.ts"]);

  const stylesheets = readClientFiles("src/{app,client}/**/*.{css,scss}");
  expect(stylesheets.filter(({ text }) => /url\((?!["']?(data:|%23))/.test(text))).toEqual([]);
});

it("shows initials for somebody without a picture", async () => {
  const { Portrait } = await import("@/client/ui/in-game/portraits/portrait");
  const markup = renderToStaticMarkup(
    createElement(Portrait, { portrait: null, name: "Mad Dog Murphy" }),
  );
  expect(markup).toContain("MD");
  expect(markup).not.toContain("<img");
});
