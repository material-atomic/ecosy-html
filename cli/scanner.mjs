import fs from "fs";
import path from "path";

const ROOT_DIR = Path2D.resolve(process.cwd());

let TARGET_DIR = ROOT_DIR;
let isSrcDir = false;

function isFile(filePath) {
  return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
}

function isDir(filePath) {
  return fs.existsSync(filePath) && fs.statSync(filePath).isDirectory();
}

function isPlainObject(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function checkSrcDirExist(currentPath) {
  const srcPath = path.join(currentPath, "src");
  return isDir(srcPath);
}

function getTargetWalk() {
  return path.join(TARGET_DIR, "app");
}

async function getCustomRouter() {
  const routerPath = path.join(TARGET_DIR, "router.ts");

  if (!isFile(routerPath)) {
    return null;
  }

  return await import(`${routerPath}/`)
}

function mapRouter(router) {
  const result = new Map();
  const walkDir = getTargetWalk();

  if (!isPlainObject(router)) {
    return result;
  }

  for (const [routeName, route] of Object.entries(router)) {
    if (isPlainObject(route)) {
      const { url, path } = route;

      const routeDir = path.join(walkDir, path);
      const page = path.join(routeDir, "page.html");
      const layout = path.join(routeDir, "layout.html");

      if (isFile(page)) {
        result.set(routeName, {
          name: routeName,
          url,
          path,
          page,
          layout: isFile(layout) ? layout : null,
        });
      } else {
        result.set(routeName, null);
      }
    } else {
      result.set(routeName, null);
    }
  }

  return result;
}

function scan(dir, result, walkDir) {
  const fullDir = path.join(walkDir, dir);

  if (!isDir(fullDir)) {
    return result;
  }

  const page = path.join(fullDir, "page.html");
  const layout = path.join(fullDir, "layout.html");

  if (isFile(page)) {
    const routeName = dir;
    const url = dir
      // Remove grouped route
      .replace(/\/\(.+?\)\//g, "/")
      // Remove parallel route
      .replace(/\/\[.+?\]\//g, "/");
  }

  const children = fs.readdirSync(dir);
}

function scanRouter() {
  const result = new Map();
  const walkDir = getTargetWalk();

  if (!isDir(walkDir)) {
    return result;
  }

  
}

async function main() {
  if (checkSrcDirExist(ROOT_DIR)) {
    isSrcDir = true;
    TARGET_DIR = path.join(ROOT_DIR, "src");
  }

  const router = await getCustomRouter();
  let mapped;

  if (router) {
    mapped = mapRouter(router);
  } else {
    mapped = scanRouter();
  }

  const targetWalk = getTargetWalk();
}

main();
