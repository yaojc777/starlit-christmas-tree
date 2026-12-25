(function () {
    'use strict';

    var DEFAULT_PHOTOS = [
        { src: './assets/photos/photo-01.jpeg', aspect: 1267 / 1901 },
        { src: './assets/photos/photo-02.jpeg', aspect: 981 / 2130 },
        { src: './assets/photos/photo-03.jpeg', aspect: 981 / 2130 },
        { src: './assets/photos/photo-04.jpeg', aspect: 981 / 2130 },
        { src: './assets/photos/photo-05.jpeg', aspect: 1267 / 1901 },
        { src: './assets/photos/photo-06.jpeg', aspect: 1267 / 845 },
        { src: './assets/photos/photo-07.jpeg', aspect: 864 / 1152 },
        { src: './assets/photos/photo-08.jpeg', aspect: 1267 / 715 }
    ];

    var DEFAULT_AUDIO_SRC = './assets/audio/jingle-bells.mp3';
    var audio = null;
    var audioKey = '';
    var objectUrl = '';

    function ensureAudio() {
        if (audio) return audio;

        audio = new Audio();
        audio.loop = true;
        audio.volume = 0.46;
        audio.preload = 'auto';
        audio.addEventListener('play', syncMusicButton);
        audio.addEventListener('pause', syncMusicButton);
        audio.addEventListener('ended', syncMusicButton);
        audio.addEventListener('error', function () {
            syncMusicButton('背景音乐暂时无法播放');
        });
        return audio;
    }

    function setAudioSource(file) {
        var player = ensureAudio();

        if (file) {
            var nextKey = 'file:' + file.name + ':' + file.size + ':' + file.lastModified;
            if (audioKey !== nextKey) {
                if (objectUrl) URL.revokeObjectURL(objectUrl);
                objectUrl = URL.createObjectURL(file);
                player.src = objectUrl;
                audioKey = nextKey;
            }
            return player;
        }

        if (audioKey !== 'default') {
            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
                objectUrl = '';
            }
            player.src = DEFAULT_AUDIO_SRC;
            audioKey = 'default';
        }
        return player;
    }

    function syncMusicButton(errorText) {
        var button = document.getElementById('music-toggle');
        if (!button) return;

        var playing = !!(audio && !audio.paused);
        button.classList.toggle('is-playing', playing);
        button.setAttribute('aria-pressed', playing ? 'true' : 'false');
        button.setAttribute('aria-label', playing ? '暂停背景音乐' : '播放背景音乐');
        button.title = errorText || (playing ? '暂停背景音乐' : '播放背景音乐');
    }

    function playMusic(file) {
        var player = setAudioSource(file);
        var result;
        try {
            result = player.play();
        } catch (error) {
            syncMusicButton();
            return Promise.resolve(false);
        }

        if (result && typeof result.then === 'function') {
            return result.then(function () {
                syncMusicButton();
                return true;
            }).catch(function () {
                syncMusicButton();
                return false;
            });
        }

        syncMusicButton();
        return Promise.resolve(true);
    }

    function toggleMusic() {
        var player = ensureAudio();
        if (player.paused) {
            playMusic();
        } else {
            player.pause();
        }
    }

    function injectMusicButton() {
        if (document.getElementById('music-toggle')) return;

        var button = document.createElement('button');
        button.id = 'music-toggle';
        button.type = 'button';
        button.setAttribute('aria-label', '播放背景音乐');
        button.setAttribute('aria-pressed', 'false');
        button.title = '播放背景音乐';
        button.innerHTML =
            '<svg class="icon-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
                'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<path d="M11 5 6 9H3v6h3l5 4z"/>' +
                '<path d="m16 9 5 6"/>' +
                '<path d="m21 9-5 6"/>' +
            '</svg>' +
            '<svg class="icon-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
                'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<path d="M11 5 6 9H3v6h3l5 4z"/>' +
                '<path d="M15.5 8.5a5 5 0 0 1 0 7"/>' +
                '<path d="M18.5 5.5a9 9 0 0 1 0 13"/>' +
            '</svg>';
        button.addEventListener('click', toggleMusic);
        document.body.appendChild(button);
        syncMusicButton();
    }

    function prepareDefaultSetupUI() {
        var photoButton = document.getElementById('photo-btn');
        if (photoButton && !photoButton.classList.contains('selected')) {
            photoButton.classList.add('default-selected');
            photoButton.textContent = document.body.dataset.defaultPhotos === 'none'
                ? '空白 · 可自行添加（最多 ' + getPhotoLimit() + ' 张）'
                : '内置 8 张 · 点击替换（最多 ' + getPhotoLimit() + ' 张）';
        }

        var musicButton = document.getElementById('music-btn');
        if (musicButton && !musicButton.classList.contains('selected')) {
            musicButton.classList.add('default-selected');
            musicButton.textContent = '内置 Jingle Bells · 点击替换';
        }
    }

    function addDefaultPhotos() {
        if (document.body && document.body.dataset.defaultPhotos === 'none') return false;
        if (window.addPhotosToRunningScene) {
            window.addPhotosToRunningScene(DEFAULT_PHOTOS);
            return true;
        }
        return false;
    }

    function isMobileDevice() {
        return /Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(navigator.userAgent)
            || Math.min(window.innerWidth, window.innerHeight) < 620;
    }

    function getPhotoLimit() {
        return isMobileDevice() ? 16 : 32;
    }

    function loadOnePhoto(file, maxEdge) {
        return new Promise(function (resolve, reject) {
            var objectUrl = URL.createObjectURL(file);
            var image = new Image();
            image.onload = function () {
                try {
                    var width = image.naturalWidth || image.width;
                    var height = image.naturalHeight || image.height;
                    var scale = Math.min(1, maxEdge / Math.max(width, height));
                    if (scale >= 0.98) {
                        resolve({ src: objectUrl, aspect: width / height });
                        return;
                    }

                    var canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, Math.round(width * scale));
                    canvas.height = Math.max(1, Math.round(height * scale));
                    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
                    URL.revokeObjectURL(objectUrl);
                    resolve({
                        src: canvas.toDataURL('image/jpeg', 0.84),
                        aspect: canvas.width / canvas.height
                    });
                } catch (error) {
                    URL.revokeObjectURL(objectUrl);
                    reject(error);
                }
            };
            image.onerror = function () {
                URL.revokeObjectURL(objectUrl);
                reject(new Error('图片读取失败'));
            };
            image.src = objectUrl;
        });
    }

    function preparePhotos(files) {
        var limit = getPhotoLimit();
        var maxEdge = limit === 16 ? 640 : 960;
        var selected = Array.prototype.slice.call(files || [], 0, limit);
        return Promise.all(selected.map(function (file) {
            return loadOnePhoto(file, maxEdge);
        }));
    }

    function boot() {
        injectMusicButton();
        prepareDefaultSetupUI();

        var backMenu = document.getElementById('back-menu');
        if (backMenu) {
            var basePath = location.pathname.replace(/[^/]*$/, '');
            backMenu.href = location.origin + basePath;
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    window.StarlitExtras = {
        DEFAULT_PHOTOS: DEFAULT_PHOTOS,
        DEFAULT_AUDIO_SRC: DEFAULT_AUDIO_SRC,
        playMusic: playMusic,
        toggleMusic: toggleMusic,
        addDefaultPhotos: addDefaultPhotos,
        prepareDefaultSetupUI: prepareDefaultSetupUI,
        getPhotoLimit: getPhotoLimit,
        preparePhotos: preparePhotos
    };
})();
