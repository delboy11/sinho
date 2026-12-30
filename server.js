const express = require('express');
const app = express();

app.get('/', function (요청, 응답) {
    응답.sendFile(__dirname + '/index.html');
});

app.listen(process.env.PORT || 8080);
