const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);

// Cấu hình Socket.io cho phép kết nối từ mọi mạng (CORS)
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Phục vụ file tĩnh
app.use(express.static(__dirname));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Quản lý phòng chơi
const rooms = new Map();

// Lắng nghe kết nối người chơi
io.on('connection', (socket) => {
    console.log('Có người chơi kết nối:', socket.id);

    // Host tạo phòng
    socket.on('create_room', (data) => {
        const roomCode = data.roomCode;
        socket.join(roomCode);
        socket.roomCode = roomCode;
        rooms.set(roomCode, { host: socket.id, guest: null });
        console.log(`Phòng ${roomCode} được tạo bởi socket ${socket.id}`);
        socket.emit('room_created', { roomCode });
    });

    // Guest tham gia phòng
    socket.on('join_room', (data) => {
        const roomCode = data.roomCode;
        const socketsInRoom = io.sockets.adapter.rooms.get(roomCode);

        if (!socketsInRoom || socketsInRoom.size === 0) {
            socket.emit('room_error', { message: 'Phòng không tồn tại!' });
            return;
        }

        if (socketsInRoom.size >= 2) {
            socket.emit('room_error', { message: 'Phòng đã đủ người chơi!' });
            return;
        }

        socket.join(roomCode);
        socket.roomCode = roomCode;
        const room = rooms.get(roomCode) || {};
        room.guest = socket.id;
        rooms.set(roomCode, room);
        console.log(`Người chơi ${socket.id} tham gia phòng ${roomCode}`);

        // Thông báo cho cả phòng là đã kết nối thành công
        io.to(roomCode).emit('player_joined', { guestId: socket.id });
    });

    // Chuyển tiếp các sự kiện game giữa các người chơi trong phòng
    socket.on('game_event', (data) => {
        if (socket.roomCode) {
            socket.to(socket.roomCode).emit('game_event', data);
        }
    });

    socket.on('disconnect', () => {
        console.log('Người chơi đã thoát:', socket.id);
        if (socket.roomCode) {
            socket.to(socket.roomCode).emit('player_left');
            const room = rooms.get(socket.roomCode);
            if (room) {
                if (room.host === socket.id) room.host = null;
                if (room.guest === socket.id) room.guest = null;
                if (!room.host && !room.guest) {
                    rooms.delete(socket.roomCode);
                }
            }
        }
    });
});

const PORT = process.env.PORT || 10000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});