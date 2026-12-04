// The background worker. Polls the jobs queue and processes messages.
// Boilerplate — minimal polling skeleton that logs received messages and
// discards them. Example branches add typed handlers (thumbnail generation,
// etc.) by matching on message.type and calling handle functions.
import { BlobServiceClient } from "@azure/storage-blob";
import { queueClient, decodeJobMessage, CONTAINER, type JobMessage } from "@project/services";
import { log } from "@project/log";

const POLL_MS = 2000;

// Creates the blob container that post photos upload into (storage.ts never
// creates it). Safe to run on every start. A failure only disables photo
// uploads — the upload route answers 503 — so the worker keeps running.
async function ensureAttachmentsContainer() {
  try {
    const connection = process.env.AZURE_STORAGE_CONNECTION_STRING ?? "UseDevelopmentStorage=true";
    const container = BlobServiceClient.fromConnectionString(connection).getContainerClient(CONTAINER);
    const { succeeded } = await container.createIfNotExists();
    log.info({ container: CONTAINER, created: succeeded }, "blob container ready");
  } catch (err) {
    log.warn({ err: String(err), container: CONTAINER }, "could not create blob container — photo uploads will fail until it exists");
  }
}

async function handle(msg: JobMessage): Promise<void> {
  log.warn({ type: msg.type, keys: Object.keys(msg) }, "worker: unhandled message type — discarding");
}

async function main() {
  await ensureAttachmentsContainer();
  const q = queueClient();
  await q.createIfNotExists();
  log.info({ queue: q.name, pollMs: POLL_MS }, "worker started — waiting for jobs (Ctrl+C to stop)");

  while (true) {
    const batch = await q.receiveMessages({ numberOfMessages: 10 });
    for (const m of batch.receivedMessageItems) {
      try {
        await handle(decodeJobMessage(m.messageText));
      } catch (err) {
        log.error({ err: String(err), raw: m.messageText.slice(0, 200) }, "job failed — discarding");
      }
      await q.deleteMessage(m.messageId, m.popReceipt);
    }
    if (batch.receivedMessageItems.length === 0) {
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
  }
}

main().catch((err) => {
  log.error({ err: String(err) }, "worker crashed — are Azurite and the db server running? (`pnpm dev`)");
  process.exit(1);
});