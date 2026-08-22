/**
 * RentSafe Goa - Hackathon Project Zip Packager
 * Creates RentSafe-Goa-Hackathon.zip for one-click download & offline submission.
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const PROJECT_DIR = __dirname;
const ZIP_OUTPUT = path.join(PROJECT_DIR, "RentSafe-Goa-Hackathon.zip");

console.log("Packaging RentSafe Goa Project into ZIP...");

try {
  // Use PowerShell Compress-Archive for reliable native Windows zip compression
  const cmd = `powershell -Command "Compress-Archive -Path '${PROJECT_DIR}\\*' -DestinationPath '${ZIP_OUTPUT}' -Force"`;
  execSync(cmd, { stdio: "inherit" });
  console.log(`\n✅ Successfully generated project ZIP archive at:\n${ZIP_OUTPUT}\n`);
} catch (err) {
  console.error("Zip packaging error:", err);
}
