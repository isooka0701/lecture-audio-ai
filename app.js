/**
 * こえのAIノート - メインプログラム (app.js)
 * (モデル廃止による404エラー対策: 最新の gemini-2.5-flash に完全アップグレードした決定版)
 */

document.addEventListener('DOMContentLoaded', () => {
  // ==========================================
  // 状態管理変数 (アプリが記憶するデータ)
  // ==========================================
  let geminiApiKey = '';
  let selectedFile = null;
  let transcriptionText = '';
  let summaryText = '';
  let pointsText = '';

  // ==========================================
  // 画面の部品（DOM）をあやつるための取得
  // ==========================================
  
  // ひみつのカギ関連
  const apiConfigToggle = document.getElementById('api-config-toggle');
  const apiConfigContent = document.getElementById('api-config-content');
  const apiToggleIcon = document.getElementById('api-toggle-icon');
  const apiKeyInput = document.getElementById('api-key-input');
  const btnSaveApiKey = document.getElementById('btn-save-api-key');
  const btnDeleteApiKey = document.getElementById('btn-delete-api-key');
  const btnTestApi = document.getElementById('btn-test-api');
  const apiKeyActions = document.getElementById('api-key-actions');
  const apiStatusBadge = document.getElementById('api-status-badge');
  const apiStatusText = document.getElementById('api-status-text');

  // 入力関連
  const lectureNameInput = document.getElementById('lecture-name-input');
  const dropZone = document.getElementById('drop-zone');
  const audioFileInput = document.getElementById('audio-file-input');
  const selectedFileArea = document.getElementById('selected-file-area');
  const fileNameDisplay = document.getElementById('file-name-display');
  const fileSizeDisplay = document.getElementById('file-size-display');
  const btnRemoveFile = document.getElementById('btn-remove-file');
  const audioPreview = document.getElementById('audio-preview');
  const btnGenerateNote = document.getElementById('btn-generate-note');

  // ローディング（ぐるぐる待機画面）関連
  const loadingCardSection = document.getElementById('loading-card-section');
  const loadingStatusTitle = document.getElementById('loading-status-title');
  const loadingStatusDetail = document.getElementById('loading-status-detail');

  // 結果表示関連
  const resultsDisplayArea = document.getElementById('results-display-area');
  const resultsLectureTitle = document.getElementById('results-lecture-title');
  const summaryResultContent = document.getElementById('summary-result-content');
  const pointsResultContent = document.getElementById('points-result-content');
  const transcriptionResultContent = document.getElementById('transcription-result-content');

  // コピーボタン関連
  const btnCopyAll = document.getElementById('btn-copy-all');
  const btnCopySummary = document.getElementById('btn-copy-summary');
  const btnCopyPoints = document.getElementById('btn-copy-points');
  const btnCopyTranscription = document.getElementById('btn-copy-transcription');

  // ポップアップ通知 (トースト)
  const toastNotification = document.getElementById('toast-notification');
  const toastMessage = document.getElementById('toast-message');
  const toastIcon = document.getElementById('toast-icon');

  // ==========================================
  // アプリが起動したときのさいしょの処理
  // ==========================================
  initApp();

  function initApp() {
    // ブラウザにカギが保存されているかチェックする
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) {
      geminiApiKey = savedKey;
      apiKeyInput.value = savedKey;
      updateApiStatus(true);
    } else {
      updateApiStatus(false);
      // カギがないときは、最初に入力欄を開いてあげる
      toggleApiConfig(true);
    }
    
    updateGenerateButtonState();
  }

  // ==========================================
  // カギ（APIキー）の管理
  // ==========================================
  
  // カギ設定画面を開いたり閉じたりする
  apiConfigToggle.addEventListener('click', () => {
    const isOpen = apiConfigContent.classList.contains('open');
    toggleApiConfig(!isOpen);
  });

  function toggleApiConfig(open) {
    if (open) {
      apiConfigContent.classList.add('open');
      apiToggleIcon.style.transform = 'rotate(180deg)';
    } else {
      apiConfigContent.classList.remove('open');
      apiToggleIcon.style.transform = 'rotate(0deg)';
    }
  }

  // カギのじゅんび状態の表示をかえる
  function updateApiStatus(isConfigured) {
    if (isConfigured) {
      apiStatusBadge.classList.add('configured');
      apiStatusText.textContent = 'じゅんびOK！';
      apiKeyActions.style.display = 'flex';
      btnSaveApiKey.innerHTML = '<i class="fa-solid fa-check"></i><span>カギを新しくする</span>';
    } else {
      apiStatusBadge.classList.remove('configured');
      apiStatusText.textContent = 'まだはいってないよ';
      apiKeyActions.style.display = 'none';
      btnSaveApiKey.innerHTML = '<i class="fa-solid fa-floppy-disk"></i><span>カギを保存する</span>';
    }
  }

  // カギを保存する
  btnSaveApiKey.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    if (!key) {
      showToast('カギを入力してください。', 'error');
      return;
    }
    
    localStorage.setItem('gemini_api_key', key);
    geminiApiKey = key;
    updateApiStatus(true);
    updateGenerateButtonState();
    showToast('ひみつのカギを保存したよ！🔑');
    toggleApiConfig(false); // 保存できたら閉じる
  });

  // カギを消す
  btnDeleteApiKey.addEventListener('click', () => {
    if (confirm('保存されているカギを消しちゃってもいいですか？')) {
      localStorage.removeItem('gemini_api_key');
      geminiApiKey = '';
      apiKeyInput.value = '';
      updateApiStatus(false);
      updateGenerateButtonState();
      showToast('カギを消したよ。🗑️', 'warning');
      toggleApiConfig(true); // 消したら入力できるよう開く
    }
  });

  // カギが本当にうごくかテストする
  btnTestApi.addEventListener('click', async () => {
    const testKey = apiKeyInput.value.trim();
    if (!testKey) {
      showToast('テストするカギを入力してください。', 'error');
      return;
    }

    btnTestApi.disabled = true;
    btnTestApi.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>テスト中... 🤔</span>';

    try {
      // 最新の安定モデル gemini-2.5-flash に変更
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${testKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Hello! Please reply with exactly "OK" if you can read this.' }] }]
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      showToast('大せいこう！AIとバッチリつながったよ！🎉');
    } catch (error) {
      console.error('API Test Error:', error);
      showToast('うまくつながらなかったよ。カギの文字が間違っていないか確認してね。😢', 'error');
    } finally {
      btnTestApi.disabled = false;
      btnTestApi.innerHTML = '<i class="fa-solid fa-circle-check"></i><span>うごくかテストする</span>';
    }
  });

  // ==========================================
  // 音声ファイルのとりあつかい
  // ==========================================

  // ドラッグ＆ドロップ（引っ張ってくる操作）のイベント
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
    }, false);
  });

  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) {
      handleAudioFile(files[0]);
    }
  });

  // クリックしてファイル選択
  dropZone.addEventListener('click', () => {
    audioFileInput.click();
  });

  audioFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleAudioFile(e.target.files[0]);
    }
  });

  // キーボード操作への対応
  dropZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      audioFileInput.click();
    }
  });

  // えらばれた音声ファイルが大丈夫かチェックする
  function handleAudioFile(file) {
    // 1. ちゃんと音のファイルか？ (拡張子でも判定)
    const isAudio = file.type.startsWith('audio/') || 
                    file.name.endsWith('.m4a') || 
                    file.name.endsWith('.mp3') || 
                    file.name.endsWith('.wav') ||
                    file.name.endsWith('.ogg') ||
                    file.name.endsWith('.webm');

    if (!isAudio) {
      showToast('音のファイルだけえらんでね！(.mp3, .wav, .m4a などだよ)', 'error');
      return;
    }

    // 2. サイズは大きすぎないか？ (最大20MB)
    const MAX_SIZE_MB = 20;
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      showToast(`ファイルが大きすぎるよ（最大${MAX_SIZE_MB}MB）。2分以内の短い音にしてね！`, 'error');
      return;
    }

    selectedFile = file;

    // ファイルの名前とサイズを画面に出す
    fileNameDisplay.textContent = file.name;
    fileSizeDisplay.textContent = formatBytes(file.size);

    // プレイヤーにセットして再生できるようにする
    const fileUrl = URL.createObjectURL(file);
    audioPreview.src = fileUrl;

    // 画面の見た目をえらんだあとの状態にかえる
    dropZone.style.display = 'none';
    selectedFileArea.style.display = 'flex';

    updateGenerateButtonState();
    showToast('おんせいファイルの準備ができたよ！🎵');
  }

  // ファイルをとりけす（×ボタン）
  btnRemoveFile.addEventListener('click', () => {
    selectedFile = null;
    audioFileInput.value = '';
    audioPreview.src = '';
    
    // 元のえらぶ画面にもどす
    selectedFileArea.style.display = 'none';
    dropZone.style.display = 'flex';

    updateGenerateButtonState();
    showToast('おんせいファイルをはずしたよ。', 'warning');
  });

  // カギとファイルが両方そろったら実行ボタンをおせるようにする
  function updateGenerateButtonState() {
    if (geminiApiKey && selectedFile) {
      btnGenerateNote.removeAttribute('disabled');
    } else {
      btnGenerateNote.setAttribute('disabled', 'true');
    }
  }

  // ==========================================
  // AIノートをつくるメイン処理 (1回のリクエストで実行)
  // ==========================================
  btnGenerateNote.addEventListener('click', async () => {
    if (!geminiApiKey) {
      showToast('カギをさきに設定してね！🔑', 'error');
      toggleApiConfig(true);
      return;
    }
    if (!selectedFile) {
      showToast('音のファイルをえらんでね！🎵', 'error');
      return;
    }

    // ぐるぐる待機画面にする
    toggleLoading(true);
    resultsDisplayArea.style.display = 'none';

    try {
      // 1. ファイルをAIに送る用の文字データ(Base64)に変換する
      updateLoadingStatus('音のデータをAIに送る準備をしているよ... 📂', 'データの形をちょっぴり変えています');
      const base64Data = await convertFileToBase64(selectedFile);
      
      // 2. 最適なMIMEタイプを取得する
      let mimeType = selectedFile.type;
      if (!mimeType) {
        mimeType = getMimeTypeFromExtension(selectedFile.name);
      }
      
      // Gemini API が確実に対応している形式にマッピングする
      mimeType = mapToSupportedMimeType(mimeType, selectedFile.name);

      // 3. プロンプトを作成する (ノートのなまえも入れる)
      updateLoadingStatus('AIノートを作成中... 🎙️', 'AIが音を聞きとって、文字おこしとまとめを同時に作っています（20秒〜40秒ほどかかります）');
      
      const lectureTitle = lectureNameInput.value.trim() || 'AIノート';
      
      const unifiedPrompt = `あなたは優秀な学習アシスタントです。
提供された音声ファイルを注意深く聴き、以下の指示に「完全に従って」処理を行ってください。

【参考情報】
ノートのなまえ: ${lectureTitle}

【指示】
1. 音声の内容を一言一句漏らさず正確に文字起こししてください（全文）。
2. 文字起こしした内容を元に、3行の要約を作成してください。
3. 講義の重要なポイントを3〜5個の箇条書きで整理してください。

【出力フォーマット】
以下の出力フォーマット（マークダウンの見出し ### ■）を「厳密に」守って出力してください。これ以外の余計な挨拶や前置き、解説の文章は絶対に含めないでください。

### ■ 3行要約
1. (ここに1行目の要約)
2. (ここに2行目の要約)
3. (ここに3行目の要約)

### ■ 重要ポイント（要点）
- (だいじなポイント1)
- (だいじなポイント2)
- (だいじなポイント3)

### ■ 文字起こし全文
(ここに文字起こしした内容をすべて書いてください)`;

      // ==========================================
      // 【API連携】Gemini API に送信！ (モデルを gemini-2.5-flash に統一)
      // ==========================================
      const generatedResultText = await callGeminiAudioAPI(base64Data, mimeType, unifiedPrompt);
      
      if (!generatedResultText || generatedResultText.trim() === '') {
        throw new Error('AIからの返信が空っぽでした。');
      }

      // 4. 返ってきた結果をパース（切り分け）して画面に流し込む
      const parsedSuccess = parseAndDisplayUnifiedResult(generatedResultText);
      
      if (!parsedSuccess) {
        throw new Error('AIの返信の形が崩れていてパースできませんでした。');
      }

      // タイトルの日付を今日にする
      const todayStr = new Date().toLocaleDateString('ja-JP', { month: '2-digit', day: '2-digit' });
      resultsLectureTitle.textContent = `📖 ${lectureTitle} (${todayStr})`;

      // 成功のポップアップをだす
      showToast('AIノートがかんせいしたよ！🎉');
      
      // 結果を見せる
      toggleLoading(false);
      resultsDisplayArea.style.display = 'block';
      
      // 結果の位置まで自動でスクロールして見やすくする
      resultsDisplayArea.scrollIntoView({ behavior: 'smooth', block: 'start' });

    } catch (error) {
      console.error('Audio processing failed:', error);
      let errMsg = '処理の途中でエラーがおきちゃったみたい。時間をおいてやりなおしてみてね。';
      
      if (error.message.includes('HTTP 400')) {
        errMsg = 'データがうまく送れませんでした。ファイル形式やサイズが適切か確認してください。';
      } else if (error.message.includes('HTTP 401') || error.message.includes('HTTP 403')) {
        errMsg = 'カギがまちがっているみたい。もう一度「ひみつのカギ設定」を確認してみてね。';
        toggleApiConfig(true);
      } else if (error.message.includes('HTTP 404')) {
        errMsg = 'AIの最新モデルへの接続が一時的に見つかりませんでした。カギの設定を見直すか、少し時間をおいてね。';
      } else if (error.message.includes('Failed to fetch')) {
        errMsg = 'AIのサーバーと通信ができませんでした。インターネットがつながっているか確認してね！';
      }
      
      showToast(errMsg, 'error');
      toggleLoading(false);
    }
  });

  // ==========================================
  // Gemini API 呼び出し (最新安定モデル gemini-2.5-flash)
  // ==========================================
  async function callGeminiAudioAPI(base64Data, mimeType, promptText) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`;
    
    const requestBody = {
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: base64Data
              }
            },
            {
              text: promptText
            }
          ]
        }
      ]
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0]) {
      return data.candidates[0].content.parts[0].text;
    } else {
      throw new Error('APIのレスポンス形式が正しくありません。');
    }
  }

  // ==========================================
  // AIから届いたテキストを綺麗に3つに切り分けて画面にセットする
  // ==========================================
  function parseAndDisplayUnifiedResult(rawText) {
    summaryText = '';
    pointsText = '';
    transcriptionText = '';

    const text = rawText.trim();

    // 各セクションの見出しの位置を探す
    const summaryHeader = '### ■ 3行要約';
    const pointsHeader = '### ■ 重要ポイント（要点）';
    const transcriptionHeader = '### ■ 文字起こし全文';

    const summaryIdx = text.indexOf(summaryHeader);
    const pointsIdx = text.indexOf(pointsHeader);
    const transcriptionIdx = text.indexOf(transcriptionHeader);

    // 見出しが正しく含まれているかチェック
    if (summaryIdx === -1 || pointsIdx === -1 || transcriptionIdx === -1) {
      console.warn('AIの返信形式に見出しが含まれていません。簡易的な自動分割を行います。');
      const lines = text.split('\n').filter(l => l.trim().length > 0);
      const third = Math.floor(lines.length / 3);
      
      summaryText = lines.slice(0, third).join('\n');
      pointsText = lines.slice(third, third * 2).join('\n');
      transcriptionText = lines.slice(third * 2).join('\n');
    } else {
      summaryText = text.substring(summaryIdx + summaryHeader.length, pointsIdx).trim();
      pointsText = text.substring(pointsIdx + pointsHeader.length, transcriptionIdx).trim();
      transcriptionText = text.substring(transcriptionIdx + transcriptionHeader.length).trim();
    }

    // 1. 3行まとめのテキストをHTMLのきれいなリスト（番号付き）にする
    let summaryHtml = '';
    const summaryLines = summaryText.split('\n').filter(line => line.trim().length > 0);
    if (summaryLines.length > 0) {
      summaryHtml = '<ol style="padding-left: 1.25rem;">';
      summaryLines.forEach(line => {
        const cleanedLine = line.replace(/^\d+[\.\s\-、：:]\s*/, '').trim();
        summaryHtml += `<li style="margin-bottom: 0.5rem;">${escapeHTML(cleanedLine)}</li>`;
      });
      summaryHtml += '</ol>';
    } else {
      summaryHtml = `<p>${escapeHTML(summaryText).replace(/\n/g, '<br>')}</p>`;
    }
    summaryResultContent.innerHTML = summaryHtml;

    // 2. 重要ポイントのテキストをHTMLのきれいなリスト（箇取り）にする
    let pointsHtml = '';
    const pointsLines = pointsText.split('\n').filter(line => line.trim().length > 0);
    if (pointsLines.length > 0) {
      pointsHtml = '<ul style="padding-left: 1.25rem; list-style-type: disc;">';
      pointsLines.forEach(line => {
        const cleanedLine = line.replace(/^[\-\*\•]\s*/, '').trim();
        pointsHtml += `<li style="margin-bottom: 0.5rem;">${escapeHTML(cleanedLine)}</li>`;
      });
      pointsHtml += '</ul>';
    } else {
      pointsHtml = `<p>${escapeHTML(pointsText).replace(/\n/g, '<br>')}</p>`;
    }
    pointsResultContent.innerHTML = pointsHtml;

    // 3. 文字おこし全文をセットする (改行を維持)
    transcriptionResultContent.innerHTML = `<p>${escapeHTML(transcriptionText).replace(/\n/g, '</p><p>')}</p>`;

    return true;
  }

  // ==========================================
  // コピーボタンをおしたときの動き
  // ==========================================

  // 文字おこし全文コピー
  btnCopyTranscription.addEventListener('click', () => {
    copyTextToClipboard(transcriptionText, '文字おこしをぜんぶコピーしたよ！📋');
  });

  // まとめコピー
  btnCopySummary.addEventListener('click', () => {
    const cleanedText = cleanMarkdownSymbols(summaryText);
    copyTextToClipboard(cleanedText, 'まとめをコピーしたよ！📝');
  });

  // ポイントコピー
  btnCopyPoints.addEventListener('click', () => {
    const cleanedText = cleanMarkdownSymbols(pointsText);
    copyTextToClipboard(cleanedText, 'だいじなポイントをコピーしたよ！💡');
  });

  // ぜんぶまとめてコピー
  btnCopyAll.addEventListener('click', () => {
    const title = lectureNameInput.value.trim() || 'AIノート';
    const date = new Date().toLocaleDateString('ja-JP');
    
    const allContent = `【こえのAIノート】
■ ノートのなまえ: ${title}
■ 作ったひにち: ${date}

==========================================
◆ 3行でまとめたもの
==========================================
${cleanMarkdownSymbols(summaryText)}

==========================================
◆ だいじなポイント
==========================================
${cleanMarkdownSymbols(pointsText)}

==========================================
◆ 話したことぜんぶ（文字おこし）
==========================================
${transcriptionText}`;

    copyTextToClipboard(allContent, 'ぜんぶまとめてコピーしたよ！🎉');
  });

  // クリップボードに文字をコピーする共通の仕組み
  function copyTextToClipboard(text, successMessage) {
    if (!text) {
      showToast('コピーする中身がないよ。', 'error');
      return;
    }
    
    navigator.clipboard.writeText(text)
      .then(() => {
        showToast(successMessage);
      })
      .catch(err => {
        console.error('Failed to copy: ', err);
        showToast('コピーにしっぱいしちゃった。手動でえらんでコピーしてね。', 'error');
      });
  }

  // 余計なマークダウン記号などをけずってきれいにコピーする
  function cleanMarkdownSymbols(mdText) {
    return mdText.replace(/###\s*■\s*/g, '')
                 .replace(/^\d+[\.\s\-]\s*/gm, '') 
                 .replace(/^[\-\*\•]\s*/gm, '')     
                 .trim();
  }

  // ==========================================
  // おたすけ・便利機能 (ユーティリティ)
  // ==========================================

  // ぐるぐる待機画面のオン・オフ
  function toggleLoading(isLoading) {
    if (isLoading) {
      loadingCardSection.style.display = 'flex';
      btnGenerateNote.disabled = true;
      btnGenerateNote.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>AIが考えているよ...</span>';
    } else {
      loadingCardSection.style.display = 'none';
      btnGenerateNote.disabled = false;
      btnGenerateNote.innerHTML = '<i class="fa-solid fa-brain"></i><span>AIにノートを作ってもらう！ 🚀</span>';
    }
  }

  // ぐるぐる画面のメッセージ書き換え
  function updateLoadingStatus(title, detail) {
    loadingStatusTitle.textContent = title;
    loadingStatusDetail.textContent = detail;
  }

  // 画面下にでてくるポップアップ通知 (トースト)
  function showToast(message, type = 'success') {
    toastMessage.textContent = message;
    
    if (type === 'success') {
      toastNotification.classList.remove('toast-error');
      toastIcon.className = 'fa-solid fa-circle-check';
      toastNotification.style.background = 'rgba(16, 185, 129, 0.95)';
    } else if (type === 'error') {
      toastNotification.classList.add('toast-error');
      toastIcon.className = 'fa-solid fa-triangle-exclamation';
      toastNotification.style.background = 'rgba(244, 63, 94, 0.95)';
    } else if (type === 'warning') {
      toastNotification.classList.remove('toast-error');
      toastIcon.className = 'fa-solid fa-circle-info';
      toastNotification.style.background = 'rgba(245, 158, 11, 0.95)';
    }

    toastNotification.classList.add('show');

    setTimeout(() => {
      toastNotification.classList.remove('show');
    }, 3000);
  }

  // 音のファイルをAIがよめるデータ（Base64）に変換する
  function convertFileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64Url = reader.result;
        const base64Data = base64Url.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = error => reject(error);
    });
  }

  // 拡張子からファイルの種類（MIMEタイプ）を推測するフォールバック
  function getMimeTypeFromExtension(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const mimeMap = {
      'mp3': 'audio/mp3',
      'mpeg': 'audio/mp3',
      'wav': 'audio/wav',
      'm4a': 'audio/m4a',
      'mp4': 'audio/mp4',
      'aac': 'audio/aac',
      'ogg': 'audio/ogg',
      'webm': 'audio/webm'
    };
    return mimeMap[ext] || 'audio/mp3';
  }

  // Gemini APIが100%確実に対応しているMIMEタイプに変換する
  function mapToSupportedMimeType(mimeType, filename) {
    const cleanMime = mimeType.toLowerCase().trim();
    
    if (filename.endsWith('.m4a') || cleanMime.includes('m4a') || cleanMime.includes('x-m4a')) {
      return 'audio/m4a';
    }
    if (cleanMime.includes('mp3') || cleanMime.includes('mpeg')) {
      return 'audio/mp3';
    }
    if (cleanMime.includes('wav') || cleanMime.includes('x-wav')) {
      return 'audio/wav';
    }
    if (cleanMime.includes('ogg')) {
      return 'audio/ogg';
    }
    if (cleanMime.includes('webm')) {
      return 'audio/webm';
    }
    
    return cleanMime || 'audio/mp3';
  }

  // ファイルサイズ（容量）をわかりやすい単位 (KB, MB) になおす
  function formatBytes(bytes, decimals = 1) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }

  // HTML文字を安全にする（変なものが実行されないためのセキュリティ）
  function escapeHTML(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});
