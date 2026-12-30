import { execFile } from "node:child_process";
import { createReadStream } from "node:fs";
import { readdir } from "node:fs/promises";
import { platform } from "node:os";
import { promisify } from "node:util";
import unzipper from "unzipper";
import {
  ERR_INSTALL_EMPTY_EXTRACTED_ASSET,
  ERR_INSTALL_FAILED_TO_EXTRACT_ASSET,
} from "../../errors";
import { handleInfoWithPath } from "../../logging";
import type { Asset } from "./types";
import { deleteAsset } from "./delete-asset";

const execFileAsync = promisify(execFile);

export async function extractZip(
  asset: Asset,
  source: string,
  destination: string,
): Promise<void> {
  let files: string[];

  try {
    if (platform() === "darwin") {
      // unzipper drops file permissions, so an extracted app couldn't run.
      await execFileAsync("/usr/bin/ditto", ["-x", "-k", source, destination]);
    } else {
      await createReadStream(source)
        .pipe(unzipper.Extract({ path: destination }))
        .promise();
    }

    files = await readdir(destination);
  } catch (cause) {
    handleInfoWithPath("Unable to extract from", source);

    await deleteAsset(source);
    await deleteAsset(destination);

    throw new Error(`${ERR_INSTALL_FAILED_TO_EXTRACT_ASSET}: ${asset.asset}`, {
      cause,
    });
  }

  if (!files.length) {
    handleInfoWithPath("Extracted asset is empty at", destination);

    await deleteAsset(source);
    await deleteAsset(destination);

    throw new Error(`${ERR_INSTALL_EMPTY_EXTRACTED_ASSET}: ${asset.asset}`);
  }
}
