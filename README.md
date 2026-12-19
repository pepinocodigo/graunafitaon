# Grau Na Fita! — versão online

## Rodar no seu computador
```
npm install
npm start
```
Abra http://localhost:3000 (dois navegadores diferentes para testar as salas).

## Publicar no Render (grátis)
1. Suba esta pasta para um repositório no GitHub.
2. No render.com: New > Web Service > conecte o repositório.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Plano Free. Quando terminar, você ganha um link `https://seu-jogo.onrender.com`.

O Render define a porta sozinho (variável PORT). Não precisa mudar nada.

## Como jogar com amigos
- Jogar > digite seu nick > Salas > **Criar sala**: aparece um código de 5 letras.
- Seus amigos: Jogar > Salas > digitam o código > Entrar.
- O host clica em **Iniciar corrida** quando todos estiverem no lobby.
- Todos correm no mesmo mapa e veem as motos uns dos outros com o nick.

## Limitações desta versão
- Os carros do trânsito são locais: cada um vê os seus.
- Os pilotos não batem uns nos outros (são fantasmas).
- O plano Free do Render "dorme" depois de um tempo sem uso; o primeiro acesso demora uns segundos.
