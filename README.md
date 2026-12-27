# Site do Static Launcher 3.1

**Versões atuais: Static Launcher 3.1.1 e Static Client 2.1.1 (solução de bugs visuais).** [Baixar para Windows](https://fefeh07.github.io/staticlauncher/#baixar)

O site do [Static Launcher](https://fefeh07.github.io/staticlauncher/), um launcher de Minecraft grátis para Windows, e do Static Client, o mod que vem com ele.

- **Site:** https://fefeh07.github.io/staticlauncher/
- **Guia:** https://fefeh07.github.io/staticlauncher/guia.html
- **Static Client:** https://fefeh07.github.io/staticlauncher/client.html

Este repositório tem só o site. O código do launcher e do client é fechado.

## Como mudar o site

As páginas ficam em `fonte/`. O `docs/` é gerado e é o que o GitHub Pages publica: não edite direto nele.

1. Mude o que quiser em `fonte/` (textos em `fonte/paginas/`, estilo em `fonte/css/site.css`, lista de mods em `fonte/mods.json`).
2. Rode `node gerar.js`. Não precisa instalar nada além do Node.
3. Envie o `fonte/` e o `docs/` juntos.

A versão e o instalador do botão de baixar ficam em `fonte/download.json`: endereço, tamanho e SHA-256. Mudou, rode `node gerar.js`.

## Direitos

© 2026 fefeh07. Todos os direitos reservados, menos o que é de outras pessoas. A fonte Rubik tem licença própria, a SIL Open Font License, em `fonte/fonts/rubik-LICENSE.txt`.

O Static Launcher não é um produto oficial do Minecraft. Não foi aprovado pela Mojang Studios nem pela Microsoft e não tem ligação com elas.

NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.