const express = require('express');
const path = require('path');
const cepRoutes = require('./routes/cep');
const enderecosRoutes = require('./routes/enderecos');

//puxa o express para dentro da variavel app para poder utilizalo
const app = express();
//marca onde vai rodar o servidor
const PORT = process.env.PORT || 3000;

//arquivos estaticos (index.html e scripts.js)
app.use(express.static(path.join(__dirname, 'public')));

//Rotas da API
app.use('/api/cep', cepRoutes);
app.use('/api/enderecos', enderecosRoutes);

//Rota não encontrada
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'rota não encontrada' });
});

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`)
});