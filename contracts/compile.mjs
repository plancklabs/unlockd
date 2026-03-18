import { compile } from "@parity/resolc";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join, dirname } from "path";

const CONTRACT_PATH = "solidity/VestingVault.sol";
const OUT_DIR = "out";

// Read OZ imports by resolving from node_modules
function resolveImport(importPath) {
  const fullPath = join("node_modules", importPath);
  return readFileSync(fullPath, "utf8");
}

// Collect all sources including OZ dependencies
function collectSources(entryPath) {
  const sources = {};
  const visited = new Set();

  function process(filePath) {
    if (visited.has(filePath)) return;
    visited.add(filePath);

    let content;
    if (filePath.startsWith("@")) {
      content = readFileSync(join("node_modules", filePath), "utf8");
    } else {
      content = readFileSync(filePath, "utf8");
    }

    sources[filePath] = { content };

    // Find imports
    const importRegex = /import\s+["']([^"']+)["']/g;
    const importFromRegex = /import\s+\{[^}]+\}\s+from\s+["']([^"']+)["']/g;

    for (const regex of [importRegex, importFromRegex]) {
      let match;
      while ((match = regex.exec(content)) !== null) {
        let importedPath = match[1];

        // Resolve relative imports
        if (importedPath.startsWith("./") || importedPath.startsWith("../")) {
          const dir = filePath.startsWith("@")
            ? dirname(join("node_modules", filePath))
            : dirname(filePath);
          importedPath = join(dir, importedPath).replace("node_modules/", "");
        }

        process(importedPath);
      }
    }
  }

  process(entryPath);
  return sources;
}

async function main() {
  console.log("Collecting sources...");
  const sources = collectSources(CONTRACT_PATH);
  console.log(`Found ${Object.keys(sources).length} source files`);

  console.log("Compiling with resolc...");
  const result = await compile(sources);

  if (!existsSync(OUT_DIR)) {
    mkdirSync(OUT_DIR, { recursive: true });
  }

  if (result.errors && result.errors.length > 0) {
    const errors = result.errors.filter((e) => e.severity === "error");
    if (errors.length > 0) {
      console.error("Compilation errors:");
      errors.forEach((e) => console.error(e.formattedMessage || e.message));
      process.exit(1);
    }
    // Print warnings
    result.errors
      .filter((e) => e.severity === "warning")
      .forEach((e) => console.warn("Warning:", e.formattedMessage || e.message));
  }

  // Extract contract artifacts
  for (const [fileName, fileContracts] of Object.entries(result.contracts || {})) {
    for (const [contractName, contract] of Object.entries(fileContracts)) {
      console.log(`Writing ${contractName} artifacts...`);

      // ABI
      writeFileSync(
        join(OUT_DIR, `${contractName}.abi.json`),
        JSON.stringify(contract.abi, null, 2)
      );

      // Bytecode (PVM)
      if (contract.evm?.bytecode?.object) {
        writeFileSync(
          join(OUT_DIR, `${contractName}.polkavm`),
          contract.evm.bytecode.object
        );
      }

      console.log(`  -> ${OUT_DIR}/${contractName}.abi.json`);
      console.log(`  -> ${OUT_DIR}/${contractName}.polkavm`);
    }
  }

  console.log("Done!");
}

main().catch((err) => {
  console.error("Compilation failed:", err);
  process.exit(1);
});
