---
name: laviya-mcp-release
description: Publish the Laviya MCP runtime to npmjs and the official MCP Registry. Use for Laviya release requests, including requests naming the laviya-agent-skills repository, npmjs, registry, or asking to resume after npm staging approval.
---

# Laviya MCP yayın akışı

## Kapsam ve paket kimliği

Bu projede normal yayın yalnızca aşağıdaki iki hedefi kapsar:

| Hedef | Kimlik | Kaynak |
| --- | --- | --- |
| npmjs | `laviya-mcp-server` | `laviya-agent-skills/mcp/package.json` |
| MCP Registry | `io.github.kartegagithub/laviya-agent-skills` | `laviya-agent-skills/mcp/server.json` |

Repository adının `laviya-agent-skills` olması, aynı adlı kök npm paketini yayımlama talimatı değildir. Kullanıcı normalde yalnızca MCP paketini yayımlar. Kök `package.json` içindeki `laviya-agent-skills` paketini bu akışta sürümleme, publish etme veya stage etme. Ancak kullanıcı açıkça bu ayrı npm paketinin yayınını da isterse kapsama al.

`mcp-remote/server.json` içindeki `io.github.kartegagithub/laviya` ayrı bir remote kayıttır. Normal MCP npm yayını bunu değiştirmez. Yalnızca kullanıcı o kaydın metadata yayınını isterse ele al.

Yayın isteği ilgili publish işlemlerini yetkilendirir; rutin adımlarda tekrar izin isteme. Kimlik doğrulama veya npm 2FA gerektirdiğinde kullanıcıya somut engeli ve gereken işlemi bildir. Bu skill kendi başına yayın yetkisi vermez. Skill oluşturma veya düzenleme isteğinde bu akışı çalıştırma.

## 1. Repository ve durumu belirle

- Varsayılan repository: `E:\Production\Laviya\laviya-agent-skills`. Taşınmışsa mevcut çalışma alanından bul.
- İlgili `AGENTS.md` talimatlarını ve `docs/MCPServerPublish.md` dosyasını oku. Bu skill'deki paket kapsamını koru.
- Git durumunu incele; kullanıcı değişikliklerini silme. Bu Windows ortamında dubious ownership hatası olursa yalnız komut için `git -c safe.directory=E:/Production/Laviya/laviya-agent-skills ...` kullan; global git ayarını gereksiz değiştirme.
- Tüm npm kurulum, pack, publish ve staging işlemlerinin çalışma dizini **`mcp/`** olmalı. Her dış yazımdan hemen önce buradaki `package.json.name` değerinin tam olarak `laviya-mcp-server` olduğunu doğrula; farklıysa dur.
- npm cache izin hatasında yazılabilir bir konum kullan: `$env:npm_config_cache='E:\Production\Laviya\_buildverify\npm-cache'`. Tokenleri, `.npmrc` veya kimlik bilgisi dosyalarını çıktıya yazma.

## 2. Canlı sürümü ve hedef sürümü karşılaştır

`mcp/` içinde:

```powershell
npm view laviya-mcp-server version --registry=https://registry.npmjs.org
curl.exe --fail --silent --show-error 'https://registry.modelcontextprotocol.io/v0.1/servers/io.github.kartegagithub%2Flaviya-agent-skills/versions/latest'
```

- `mcp/package.json`, `mcp/package-lock.json`, `mcp/server.json.version` ve `mcp/server.json.packages[0].version` değerlerini kontrol et.
- Depodaki sürüm canlıdan yüksek ve henüz yayımlanmamışsa hazırlanmış sürümü kullan; otomatik olarak bir kez daha artırma.
- Yeni sürüm gerçekten gerekiyorsa kullanıcı sürüm tercihini uygula; tercih yoksa patch artır. `mcp/` içinde `npm version patch --no-git-tag-version` kullan ve `server.json` içindeki iki sürümü de eşitle. Kök paket manifestlerini değiştirme.
- Aynı sürüm npm'de zaten varsa değiştirerek yeniden yayımlamaya çalışma. npm tarball shasum/integrity bilgisini yerel paketle karşılaştır. İçerik eşleşiyorsa yalnız eksik Registry adımından devam et; farklı içerik için yeni sürüm gerekir.
- npm ve Registry zaten hedef sürümdeyse ve içerik doğruysa tekrar publish yapma.

## 3. Kalite kontrollerini tamamla

Her komutu `mcp/` içinde sırayla çalıştır; başarısız komuttan sonra yayına geçme. PowerShell'de native komutlar için `$LASTEXITCODE` kontrol et.

```powershell
npm ci
npm run verify:versions
npm run verify:assets
npm run typecheck
npm test
npm run build
npm pack --dry-run --json
npm run smoke:package
npm audit --audit-level=moderate
```

- Sürüm değişmişse pack/publish öncesinde yeniden build et. Runtime sürümü `src/version.ts` üzerinden paket manifestinden okunur; sabit bir sürüm ekleme.
- Tarball listesini incele: `dist`, gereken prompt/schema assetleri, examples, images ve README bulunmalı. Token dosyaları, `.npmrc`, `.env`, `node_modules` ve gereksiz kaynaklar girmemeli. `tokenUsage.js` gibi uygulama dosyalarını sırf adında token geçiyor diye secret sayma.
- `smoke:package`, tarball'u ayrı geçici dizine kurmalı, paketlenmiş `dist/index.js` dosyasını MCP istemcisiyle başlatmalı ve `laviya_diagnostics` aracını doğrulamalı. Canlı Laviya API'sinde işlem yapmamalı.
- Windows'ta mevcut smoke script'i `execFile('npm.cmd', ...)` nedeniyle `spawn EINVAL` verebilir. Bu bir test başarısı değildir. Aynı script mantığını geçici bir uyarlamada çalıştır: `npm.cmd` yerine `process.execPath` ile npm'in `node_modules/npm/bin/npm-cli.js` dosyasını argüman olarak çağır. npm konumunu `Get-Command npm.cmd` ile bul; argümanları dizi olarak geçir. Geçici uyarlamada repository/SDK import yollarını doğru çöz. Kalıcı kaynak değişikliği gerekmiyorsa yapma. Testi atlayıp başarılı raporlama.
- Derleme git tarafından izlenen `mcp/dist` dosyalarını güncelleyebilir. Son raporda ilgili yerel değişiklikleri belirt; kendiliğinden commit, tag veya push yapma.

## 4. npmjs yayını veya staging

Önce çalışma dizinini ve `package.json.name === 'laviya-mcp-server'` koşulunu yeniden doğrula.

```powershell
npm publish --access public --registry=https://registry.npmjs.org
```

Başarılıysa adım 6'ya geç. `E_STAGE_REQUIRED` varsa aynı doğrudan publish komutunu tekrarlama; staging akışına geç.

`npm stage` mevcut CLI'da bulunmuyorsa destekleyen bir CLI kullan. Bu ortamda npm `12.2.3`, Node `24.21.0` ile çalıştı. Ortam değişmişse engines uyumluluğunu doğrula. Global npm kurulumunu değiştirmek yerine `npx --yes npm@12.2.3` kullanılabilir.

```powershell
npx --yes npm@12.2.3 stage list laviya-mcp-server --json
npx --yes npm@12.2.3 stage publish --access public --registry=https://registry.npmjs.org --json
```

Önce mevcut staging kayıtlarını incele. Aynı sürüm ve içerik için onay bekleyen kayıt varsa yeniden stage etme. Yeni kayıt oluşturduysan `stageId`, version ve shasum/integrity bilgisini sakla. Büyük pack JSON çıktısını bütünüyle basmak yerine bu alanları özetle.

## 5. Kullanıcının npm 2FA onayı gerekiyorsa

- Staging durumunu `stage list` / `stage view <stage-id>` ile doğrula. `validating` veya onay bekleyen kayıt henüz canlı yayın değildir. Doğrulama başarısızsa sebebi çöz; aynı paketi körlemesine tekrar yükleme.
- Kullanıcıya yalnız `laviya-mcp-server@<hedef-sürüm>` kaydını npmjs **Staged Packages** bölümünden 2FA ile onaylaması gerektiğini bildir. Paket ve stage ID bilgisini ver.
- Neden durduğunu açıkla: npm tokeni yalnız staging yetkisine sahip; canlı yayın için hesapta 2FA onayı gerekiyor. Bu bir skill kaynaklı ek onay kuralı değildir.
- Bu noktada Registry yayını yapma ve işin tamamlandığını söyleme. Token değiştirerek veya alternatif kimlik bilgileri arayarak npm onay koşulunu aşmaya çalışma.
- Kullanıcı "onayladım" dediğinde yeniden sürüm artırma, yeniden stage etme veya kök skills paketini yayımlama. Mevcut hedef sürümün canlı olduğunu adım 6 ile doğrula ve eksik Registry adımına devam et.

## 6. npm canlı yayınını doğrula

```powershell
npm view laviya-mcp-server@<hedef-sürüm> version dist.shasum dist.integrity --json --registry=https://registry.npmjs.org
npm view laviya-mcp-server dist-tags.latest --registry=https://registry.npmjs.org
```

Sürümün canlıda bulunduğunu, içerik hash'inin test edilen/stage edilen tarball ile eşleştiğini ve normal stabil yayında `latest` etiketinin hedef sürümü gösterdiğini doğrula. npm yayını doğrulanmadan Registry'ye geçme. Kısa yayılım gecikmelerinde sınırlı tekrar kontrolü yap; yeni yayın oluşturma. Daha yeni bir sürüm varsa `latest` etiketini geriye taşıma.

## 7. MCP Registry yayını

`mcp/` içinde yayıncı: `.tools/mcp-publisher.exe`. Önce `server.json` kimliği, npm identifier ve sürümlerini yeniden doğrula. CLI gerekiyorsa kurulum bilgisi için `docs/MCPServerPublish.md` kullan.

```powershell
.\.tools\mcp-publisher.exe validate .\server.json
$registryGithubToken = (Get-Content -LiteralPath '.\.mcpregistry_github_token' -Raw).Trim()
.\.tools\mcp-publisher.exe login github -token $registryGithubToken
.\.tools\mcp-publisher.exe publish .\server.json
```

Her adımın çıkış kodunu kontrol et. Tokeni veya `.mcpregistry_registry_token` içeriğini yazdırma. `401` / expired durumunda yeniden login yapıp yayın durumunu kontrol et; yalnız yayın eksikse tekrar dene. Daha önce yayımlanmış sürümü sırf tekrar denemek için artırma. Eski publisher `validate` desteklemiyorsa yerel manifest kontrollerini yap; CLI eksikliğini açıkça belirt.

## 8. Son doğrulama ve rapor

Adım 2'deki Registry latest endpoint'ini yeniden oku. Şunları doğrula:

- `server.name`: `io.github.kartegagithub/laviya-agent-skills`
- `server.version` ve `server.packages[0].version`: hedef sürüm
- `server.packages[0].identifier`: `laviya-mcp-server`
- `_meta['io.modelcontextprotocol.registry/official'].status`: `active`
- `_meta['io.modelcontextprotocol.registry/official'].isLatest`: `true`

npm ve Registry sonuçları doğrulanınca tamamlandı de; paket adı/sürümü, Registry adı/sürümü ve kontrol sonucunu kısaca bildir. Yerelde kalan kaynak veya build değişikliklerini belirt. Kısmi başarıda hangi hedefin canlı, hangisinin beklemede olduğunu açıkça ayır. Kök skills paketini veya remote kaydını yayımlamış gibi bir sonuç bildirme.
