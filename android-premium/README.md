# FinZoni para Android

Cliente híbrido com WebView atualizado para Android 8 ou superior. Conecta-se a https://fin-zoni.vercel.app e requer internet. O login fica separado do navegador. O pacote com.finzoni.premium pode coexistir com o protótipo Expo. O app acompanha a versão web e aplica os estilos e controles locais de assets após o carregamento. Alterações nesses arquivos exigem outro APK.

A pasta do cabeçalho reúne CSV do Despezzas e backup JSON. O seletor de documentos do sistema concede acesso individual. O backup não é criptografado. O painel Open Finance fica oculto nesta edição. O ditado depende do serviço de reconhecimento de voz do Android, que pode processar áudio pela internet. A transcrição fica para revisão antes do envio.

## Compilação

Use Bash, Python 3, JDK 17, Android SDK Platform 35 e Build Tools 35. Configure SDK_TOOLS com o diretório dos Build Tools e ANDROID_JAR com o caminho de platforms/android-35/android.jar. ECJ é opcional e aponta para o JAR do compilador Eclipse. Defina FZ_KEYSTORE com um arquivo de assinatura de uma única chave fora do repositório e FZ_PASS por um gerenciador de segredos. A chave e o repositório de chaves devem usar a mesma senha.

Execute `bash android-premium/build.sh`. A saída mostra o caminho do APK assinado, o certificado e o SHA-256. Para definir outro destino, configure FZ_OUTPUT com um caminho absoluto. Preserve a chave de assinatura em armazenamento seguro e incremente versionCode nas atualizações.

## Validação em aparelho

Verifique login, três temas, teclado, Voltar, gesto na barra, ditado sem envio automático, impressão, CSV fictício e backup em pasta privada. Confirme a recuperação ao abrir sem rede e tentar novamente após reconectar. Use uma conta de teste. Mudanças no DOM do site exigem nova verificação da integração.
