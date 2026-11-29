import process from "node:process";
import type { InputEvent } from "../../src/core/input.js";
import { createTerminalInput } from "../../src/renderers/terminal-input.js";

function keyName(event: InputEvent): string {
    return event.ctrl ? `ctrl-${event.key}` : event.key;
}

const input = createTerminalInput({
    onEvent(event) {
        process.stdout.write(`${keyName(event)}\n`);
        if (event.ctrl && event.key === "c") {
            input.stop();
            process.exit(0);
        }
    },
});

process.stdout.write("Press keys. Ctrl+C exits.\n");
input.start();
