const { Chess } = require('chess.js')
const express = require('express')
const http = require('http')
const socket = require('socket.io')
const path = require('path')
const cors = require('cors')

const app = express()
app.use(cors())
const port = 8000

const server = http.createServer(app)
const io = socket(server, {
  cors: {
    origin: "*", // Replace with your frontend origin
    methods: ["GET", "POST"],
    credentials: true
  }
})


let arr = [];

app.set("view engine", "ejs")
app.use(express.static(path.join(__dirname, 'public')))


app.get('/', (req, res) => {
  res.render("index")
})

io.on("connection", (socket) => {
  console.log("connected ");

  

  if (arr.length == 0 || arr[arr.length - 1]?.black != null) {
    const chess = new Chess();
    const gameinfo = {
      "white": socket.id,
      "black": null,
      "game": chess
    }
    arr.push(gameinfo);

    // io.to(gameinfo.black).emit("chance","black")
    io.to(gameinfo.white).emit("gameStatus",{fen : gameinfo.game.fen()})
    io.to(gameinfo.white).emit("waitLobby",true)
  }
  else {
    const last = arr[arr.length - 1];
    if (last && last.black == null) {
      last.black = socket.id;
    }
    io.to(last.black).emit("chance","black")
    io.to(last.black).emit("gameStatus",{fen : last.game.fen()})
    // io.to(last.black).emit("gmaeStatus",last.game)
    io.to(last.white).emit("waitLobby",false)
    io.to(last.black).emit("waitLobby",false)
  }

  socket.on("move", (move) => {
    const gameInfo = arr.find(elem =>
      elem.white === socket.id || elem.black === socket.id
    );
    try {
      const game = gameInfo.game;
      if (game.isDraw() || game.isCheckmate()) return;
      if (game.turn() === 'w' && gameInfo.white !== socket.id) return;
      if (game.turn() === 'b' && gameInfo.black !== socket.id) return;
      game.move(move)
      console.log(move);
      
      io.to(gameInfo.black).emit("gameStatus",{fen : game.fen()})
    
      io.to(gameInfo.white).emit("gameStatus",{fen : game.fen()})
      
    } catch (error) {
      console.log(error);
    }
  })

  socket.on("disconnect", () => {
    const index = arr.findIndex(elem =>
      elem.white === socket.id || elem.black === socket.id
    );
    gameInfo = arr[index];
    gameInfo.game = new Chess();

    if (gameInfo.black === socket.id) {
      io.to(gameInfo.white).emit("playerDisconnected")
      io.to(gameInfo.white).emit("gameStatus",{fen : gameInfo.game.fen()})
      gameInfo.black = null;
    }
    else {
      io.to(gameInfo.black  ).emit("playerDisconnected")
      gameInfo.white = gameInfo.black;
      gameInfo.black = null;
    }
    if(!gameInfo.white && !gameInfo.black){
      arr.splice(index,1)
      
    }
    console.log(arr);

  })

  

  console.log(arr);


})

server.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})