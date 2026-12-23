/* eslint-disable @typescript-eslint/no-require-imports */
const net = require("node:net");
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const first = args[0];
  const host = typeof first === "object" && first !== null
    ? first.host || first.hostname
    : typeof args[1] === "string" ? args[1] : undefined;
  if (host && !["127.0.0.1", "::1", "localhost"].includes(host)) {
    throw new Error("Outbound network access blocked by QA harness");
  }
  return connect.apply(this, args);
};
