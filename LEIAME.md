# EchoShow 2

**Testar no PC:** em `C:\EchoShow2`, rode `python -m http.server 8000` e abra http://localhost:8000

**No J5 Prime:** publique a pasta em um endereço HTTPS (ex.: GitHub Pages) e abra no Chrome.
Por HTTP na rede local, o modo offline, a bateria e a tela sempre ligada podem não funcionar.

**Limites do navegador:** brilho, alarmes com a tela apagada e ajustes do Android exigem um app nativo.

## Atualização 2
**Visual:** fotos, estilos de vidro, temas, layout, modo ambiente e Spotify ficam no botão Visual.

**Spotify:** em developer.spotify.com/dashboard, crie um app (Web API), cadastre o Redirect URI mostrado na tela e copie o Client ID. Aceita HTTPS ou http://127.0.0.1 (não use localhost). O dono do app precisa ter Premium, os controles exigem Premium e o modo de desenvolvimento aceita até 5 usuários cadastrados.

**WhatsApp (ainda não implementado):** o navegador não lê notificações do Android, e a API WhatsApp Business não acessa conversas pessoais. É preciso um app Android à parte, com NotificationListenerService e sua autorização em "Acesso a notificações", filtrando o pacote com.whatsapp. Ele pode exibir o painel em um WebView e entregar remetente, hora e prévia ao JavaScript, sem enviar nada para a internet.

**Pendências:** arrastar e soltar, layouts salvos, tamanho individual dos cartões.
