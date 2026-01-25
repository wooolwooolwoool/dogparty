const WebSocket = require("ws");

/**
 * ===== 設定 =====
 */
const PORT = 8080;

/**
 * ===== データ構造 =====
 */

// roomId -> { id, name, members: Set<Client> }
const rooms = new Map();

// ws -> Client
const clients = new Map();

// typing_info = {
//  "Room1":
//   [
//     { userId, count },
//     ...
//   ],
//  ...
// }
const typingInfo = new Map();

let sendTimer = null;

/**
 * Client = {
 *   ws,
 *   name,
 *   roomId
 * }
 */

/**
 * 初期部屋を作っておく（テスト用）
 */
function createInitialRooms() {
  for (let i = 1; i <= 3; i++) {
    const id = `room-${i}`;
    rooms.set(id, {
      id,
      name: `Dog Park ${i}`,
      members: new Set(),
    });
  }
}

createInitialRooms();

/**
 * ===== WebSocket サーバ =====
 */
const wss = new WebSocket.Server({ port: PORT });

console.log(`🐶 DogPupParty Server running on ws://localhost:${PORT}`);

let clientIdCounter = 1;

wss.on("connection", (ws) => {
  console.log("Client connected");
  let id = clientIdCounter++;
  const client = {
    ws,
    name: "Anonymous",
    roomId: null,
    userId: id,
  };

  clients.set(ws, client);

  client.ws.send(
    JSON.stringify({
      type: "yourId",
      id: client.userId,
    })
  );

  ws.on("message", (message) => {
    try {
      const data = JSON.parse(message.toString());
      handleMessage(client, data);
    } catch (e) {
      console.error("Invalid message", e);
    }
  });

  ws.on("close", () => {
    console.log("Client disconnected");
    leaveRoom(client);
    clients.delete(ws);
  });
});

/**
 * ===== メッセージ処理 =====
 */
function handleMessage(client, data) {
console.info("Get message type:", data.type);
  switch (data.type) {
    case "getRooms":
      sendRooms(client);
      break;

    case "joinRoom":
      joinRoom(client, data.roomId, data.userId, data.userName, data.dogStyle);
      break;

    case "typingDiffs":
      console.info("Receive typing diffs:", data);
      receiveTyping(data.roomId, data.userId, data.count);
      break;

    default:
      console.warn("Unknown message type:", data.type);
  }
}

/**
 * ===== 各種処理 =====
 */

function sendRooms(client) {
  const roomList = Array.from(rooms.values()).map((r) => ({
    id: r.id,
    name: r.name,
    count: r.members.size,
  }));

  client.ws.send(
    JSON.stringify({
      type: "rooms",
      rooms: roomList,
    })
  );
}

function joinRoom(client, roomId, userId, name, dogStyle) {
  leaveRoom(client);

  const room = rooms.get(roomId);
  if (!room) {
      console.log(`Room ${roomId} does not exist`);
      return;
  }

  client.name = name || "Anonymous";
  client.userId = userId;
  client.dogStyle = dogStyle || "dog_Corgi.jpg";

  room.members.add(client);

  console.log(`${client.name} (${client.userId}) joined ${roomId}`);

  if (!typingInfo.has(roomId)) {
    typingInfo.set(roomId, []);
  }
  if (!sendTimer) {
    sendTimer = setInterval(() => {
      typingInfo.forEach((infoList, rId) => {
        const room = rooms.get(rId);
        if (!room) return;

        broadcastTyping(null, rId, infoList);
      });
    }, 5000);
  }
  broadcastRoomMembers(room);
}

function leaveRoom(client) {
  rooms.forEach((room) => {
    room.members.forEach((c) => {
      if (c.userId === client.userId) {
        room.members.delete(c);
        typingInfo.get(room.id)?.splice(
          typingInfo.get(room.id).findIndex((i) => i.userId === c.userId),
          1
        );
      }
      if (room.members.size === 0) {
        typingInfo.delete(room.id);
      }
      console.log(`${client.name} left ${room.id}`);

      broadcastRoomMembers(room);
    });
  });
}

function receiveTyping(roomId, userId, count) {
  const room = rooms.get(roomId);
  if (!room) return;

  const infoList = typingInfo.get(roomId);
  if (!infoList) return;

  let info = infoList.find((i) => i.userId === userId);
  if (!info) {
    info = { userId, count: 0 };
    infoList.push(info);
  }

  info.count += count;
}

function broadcastRoomMembers(room) {
  const members = Array.from(room.members).map((c) => ({
    name: c.name,
    userId: c.userId,
  }));
  console.log(`Broadcasting members of room ${room.id}:`, members);

  const msg = JSON.stringify({
    type: "roomMembers",
    roomId: room.id,
    members: members,
  });

  room.members.forEach((c) => {
    c.ws.send(msg);
  });
}

function broadcastTyping(client, roomId, infoList) {
  // typing_info = [
  //   { userId, count },
  //   ...
  // ]
  const room = rooms.get(roomId);
  if (!room) return;

  const msg = JSON.stringify({
    type: "typingInfo",
    typing_info: infoList.map((i) => ({
      userId: i.userId,
      count: i.count,
    }))
  });
  // Reset count after broadcasting
  infoList.forEach((i) => {
    i.count = 0;
  });
  room.members.forEach((c) => {
    if (c !== client) {
      c.ws.send(msg);
    }
  });
}
