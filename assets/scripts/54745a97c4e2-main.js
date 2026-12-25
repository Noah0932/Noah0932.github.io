(function () {
    var historyContainer = document.getElementById('history-container');
    var wrapper = document.getElementById('history_container_wrapper');
    if (!historyContainer || !wrapper) return;
    if (wrapper.children && wrapper.children.length > 0) return;

    function append(parent, text) {
        if (typeof text === 'string') {
            var temp = document.createElement('div');
            temp.innerHTML = text;
            var frag = document.createDocumentFragment();
            while (temp.firstChild) {
                frag.appendChild(temp.firstChild);
            }
            parent.appendChild(frag);
        } else {
            parent.appendChild(text);
        }
    }

    function pad2(num) {
        return num < 10 ? '0' + String(num) : String(num);
    }

    function getHistoryMeta() {
        var now = new Date();
        var month = pad2(now.getMonth() + 1);
        var day = pad2(now.getDate());
        var key = 'S' + month + day;
        var path = '/gh/Zfour/Butterfly-card-history@latest/baiduhistory/json/' + month + '.json';
        return {
            key: key,
            urls: [
                'https://fastly.jsdelivr.net' + path,
                'https://cdn.jsdelivr.net' + path
            ]
        };
    }

    function fetchJsonWithFallback(urls, index) {
        if (index >= urls.length) {
            return Promise.reject(new Error('All history calendar mirrors failed'));
        }
        return fetch(urls[index])
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.json();
            })
            .catch(function () {
                return fetchJsonWithFallback(urls, index + 1);
            });
    }

    function hideCard() {
        var card = historyContainer.closest ? historyContainer.closest('.card-history') : null;
        if (card) card.style.display = 'none';
    }

    var meta = getHistoryMeta();
    fetchJsonWithFallback(meta.urls, 0)
        .then(function (data) {
            var list = data && data[meta.key];
            if (!Array.isArray(list) || list.length === 0) {
                hideCard();
                return;
            }
            var htmlItem = '';
            for (var i = 0; i < list.length; i++) {
                var item = list[i];
                if (!item) continue;
                htmlItem +=
                    '<div class="swiper-slide history_slide"><span class="history_slide_time">A.D.' +
                    String(item.year || '') +
                    '</span><span class="history_slide_link">' +
                    String(item.title || '') +
                    '</span></div>';
            }
            var currentWrapper = document.getElementById('history_container_wrapper');
            if (!currentWrapper || currentWrapper.children.length > 0) return;
            append(currentWrapper, htmlItem);

            if (typeof Swiper !== 'function') return;
            var swiperHistory = new Swiper('.history_swiper-container', {
                passiveListeners: true,
                spaceBetween: 30,
                effect: 'coverflow',
                coverflowEffect: {
                    rotate: 30,
                    slideShadows: false
                },
                loop: list.length > 1,
                direction: 'vertical',
                autoplay: {
                    disableOnInteraction: true,
                    delay: 5000
                },
                mousewheel: false
            });

            var container = document.getElementById('history-container');
            if (container && swiperHistory && swiperHistory.autoplay) {
                container.onmouseenter = function () {
                    swiperHistory.autoplay.stop();
                };
                container.onmouseleave = function () {
                    swiperHistory.autoplay.start();
                };
            }
        })
        .catch(function () {
            hideCard();
        });
})();
