import { config } from './config/env.js';
import { createStore } from './store/index.js';
import { createAssistant } from './services/assistant/index.js';
import { BookService } from './services/bookService.js';
import { createApp } from './app.js';

const { store, mode } = await createStore(config);
const assistant = createAssistant(config);
if (assistant.notice) console.warn(assistant.notice);
const service = new BookService(store, assistant);
const app = createApp(service, { config, storeMode: mode });

app.listen(config.port, () => {
  console.log(
    `Imprintly AI server listening on http://localhost:${config.port} ` +
      `(store: ${mode}, assistant: ${assistant.provider.label})`,
  );
});
