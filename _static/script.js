// Shared UI runtime namespace, populated by the IIFEs below.
window.__earendilUiRuntime = window.__earendilUiRuntime || {};

// Site menu toggle (top-right navigation)
(function() {
  var uiRuntime = window.__earendilUiRuntime;
  var menuRuntime = uiRuntime.menu || (uiRuntime.menu = {});

  function rectanglesOverlap(a, b, epsilon) {
    if (!a || !b) return false;
    var overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    var overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return overlapX > epsilon && overlapY > epsilon;
  }

  function updateMenuOverlapBackdrop(menu) {
    if (!menu) return;

    var links = menu.querySelector('.menu-links');
    var isOpen = menu.classList.contains('is-open') && links && !links.hidden;
    if (!isOpen) {
      menu.classList.remove('has-overlap-backdrop');
      return;
    }

    var pageSurface = document.querySelector('.content-page .content-surface');
    if (!pageSurface) {
      menu.classList.remove('has-overlap-backdrop');
      return;
    }

    var menuRect = menu.getBoundingClientRect();
    var surfaceRect = pageSurface.getBoundingClientRect();
    var shouldShowBackdrop = rectanglesOverlap(menuRect, surfaceRect, 1);
    menu.classList.toggle('has-overlap-backdrop', shouldShowBackdrop);
  }

  function scheduleMenuOverlapBackdropUpdate(menu) {
    if (!menu) return;
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(function() {
        updateMenuOverlapBackdrop(menu);
      });
    } else {
      setTimeout(function() {
        updateMenuOverlapBackdrop(menu);
      }, 0);
    }
  }

  function syncMobileMenuState(menu) {
    var isMobile = window.matchMedia('(max-width: 800px)').matches;
    var isOpen = !!(menu && menu.classList.contains('is-open'));
    document.body.classList.toggle('mobile-menu-open', isMobile && isOpen);
  }

  function setMenuExpanded(menu, isOpen) {
    if (!menu) return;
    var links = menu.querySelector('.menu-links');
    var triggerButton = menu.querySelector('.menu-trigger-toggle');
    var isMobile = window.matchMedia('(max-width: 800px)').matches;

    if (menu._closeTimer) {
      clearTimeout(menu._closeTimer);
      menu._closeTimer = null;
    }

    if (isOpen) {
      menu.classList.remove('is-closing');
      if (links) links.hidden = false;
      menu.classList.add('is-open');
    } else {
      menu.classList.remove('is-open');
      if (links && !links.hidden && isMobile) {
        menu.classList.add('is-closing');
        menu._closeTimer = setTimeout(function() {
          links.hidden = true;
          menu.classList.remove('is-closing');
          menu._closeTimer = null;
        }, 180);
      } else {
        if (links) links.hidden = true;
        menu.classList.remove('is-closing');
      }
    }

    if (triggerButton) {
      triggerButton.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      var menuKey = isOpen ? 'common.aria.closeMenu' : 'common.aria.openMenu';
      triggerButton.setAttribute('aria-label', window.i18n.t(menuKey));
    }
    syncMobileMenuState(menu);
    updateMenuOverlapBackdrop(menu);
    scheduleMenuOverlapBackdropUpdate(menu);
  }

  function initSiteMenu() {
    var menu = document.querySelector('[data-site-menu]');
    if (!menu) return;

    var triggerButton = menu.querySelector('.menu-trigger-toggle');
    if (!triggerButton) return;

    if (!triggerButton.dataset.initialized) {
      triggerButton.dataset.initialized = 'true';

      function toggleMenu() {
        var isOpen = !menu.classList.contains('is-open');
        setMenuExpanded(menu, isOpen);
      }

      function closeMenuOnMobile() {
        if (!window.matchMedia('(max-width: 800px)').matches) return;
        setMenuExpanded(menu, false);
      }

      triggerButton.addEventListener('click', toggleMenu);

      var menuPanel = menu.querySelector('.menu-links');
      if (menuPanel && !menuPanel.dataset.initialized) {
        menuPanel.dataset.initialized = 'true';
        menuPanel.addEventListener('click', function(event) {
          if (event.target !== menuPanel) return;
          setMenuExpanded(menu, false);
          triggerButton.focus();
        });
      }

      menu.querySelectorAll('.menu-links a').forEach(function(link) {
        if (link.dataset.mobileCloseBound) return;
        link.dataset.mobileCloseBound = 'true';
        link.addEventListener('click', closeMenuOnMobile);
      });

      if (!menuRuntime.mobileMenuKeyboardBound) {
        menuRuntime.mobileMenuKeyboardBound = true;
        document.addEventListener('keydown', function(event) {
          if (!window.matchMedia('(max-width: 800px)').matches) return;
          var navMenu = document.querySelector('[data-site-menu].is-open');
          if (!navMenu) return;

          var navTrigger = navMenu.querySelector('.menu-trigger-toggle');
          if (event.key === 'Escape') {
            // An open language list inside the menu takes Escape first.
            if (event.defaultPrevented || navMenu.querySelector('.lang-menu:not([hidden])')) return;
            event.preventDefault();
            setMenuExpanded(navMenu, false);
            if (navTrigger) navTrigger.focus();
            return;
          }

          if (event.key !== 'Tab') return;
          var focusable = Array.prototype.slice.call(
            navMenu.querySelectorAll('.menu-trigger button, .menu-links a, .menu-links button')
          ).filter(function(element) {
            return !element.hidden && element.getClientRects().length > 0;
          });
          if (!focusable.length) return;

          var first = focusable[0];
          var last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        });
      }

      if (!menuRuntime.overlapBackdropBound) {
        menuRuntime.overlapBackdropBound = true;

        function refreshMenuOverlapBackdrop() {
          var navMenu = document.querySelector('[data-site-menu]');
          if (!navMenu) return;
          syncMobileMenuState(navMenu);
          updateMenuOverlapBackdrop(navMenu);
          scheduleMenuOverlapBackdropUpdate(navMenu);
        }

        window.addEventListener('resize', refreshMenuOverlapBackdrop);
        document.body.addEventListener('htmx:afterSettle', refreshMenuOverlapBackdrop);
      }
    }

    updateMenuOverlapBackdrop(menu);
    scheduleMenuOverlapBackdropUpdate(menu);
  }

  // Re-sync menu state when the active language changes, so the aria-label
  // reflects the current open/close state in the new language.
  window.addEventListener('languagechange', function() {
    var menuList = document.querySelectorAll('[data-site-menu]');
    menuList.forEach(function(navMenu) {
      var triggerBtn = navMenu.querySelector('.menu-trigger-toggle');
      if (!triggerBtn) return;
      var open = navMenu.classList.contains('is-open');
      var menuKey = open ? 'common.aria.closeMenu' : 'common.aria.openMenu';
      triggerBtn.setAttribute('aria-label', window.i18n.t(menuKey));
    });
  });

  initSiteMenu();
  document.body.addEventListener('htmx:afterSettle', initSiteMenu);
})();

// Subscribe form handling (updates page email flow)
(function() {
  function initUpdatesForm() {
    var form = document.querySelector('[data-subscribe-form]');
    if (!form || form.dataset.initialized) return;
    form.dataset.initialized = 'true';

    var input = document.getElementById('updates-email');
    if (!input) return;

    var enterBtn = document.getElementById('updates-enter');
    var messageEl = document.getElementById('updates-message');
    var wrapper = form.querySelector('.updates-input-wrapper');
    var isPlaceholder = input.value === '';
    var wasValid = false;

    // Create hidden measuring element for auto-sizing
    var measure = document.createElement('span');
    measure.className = 'updates-measure';
    measure.setAttribute('aria-hidden', 'true');
    wrapper.appendChild(measure);

    function updateInputWidth() {
      var text = input.value || input.placeholder || '';
      measure.textContent = text;
      // Add a small buffer for the caret
      var width = measure.offsetWidth + 2;
      input.style.width = width + 'px';
    }

    // Valid email: user@domain.tld where tld has 2+ chars after final dot
    function isValidEmail(email) {
      var atIndex = email.indexOf('@');
      if (atIndex < 1) return false;
      var domain = email.slice(atIndex + 1);
      var lastDot = domain.lastIndexOf('.');
      if (lastDot < 1) return false;
      var tld = domain.slice(lastDot + 1);
      return tld.length >= 2;
    }

    function showValidGlow() {
      // Remove and re-add to restart animation
      input.classList.remove('valid-glow');
      void input.offsetWidth; // Force reflow
      input.classList.add('valid-glow');
    }

    function hideValidGlow() {
      input.classList.remove('valid-glow');
    }

    function updateState() {
      var val = input.value;
      var isEmpty = val === '';
      var isValid = isValidEmail(val);

      updateInputWidth();

      if (isEmpty) {
        isPlaceholder = true;
        input.classList.add('placeholder-text');
        hideValidGlow();
        if (enterBtn) enterBtn.hidden = true;
        wasValid = false;
      } else if (isValid) {
        isPlaceholder = false;
        input.classList.remove('placeholder-text');
        // Trigger glow animation when becoming valid
        if (!wasValid) {
          showValidGlow();
        }
        if (enterBtn) enterBtn.hidden = false;
        wasValid = true;
      } else {
        isPlaceholder = false;
        input.classList.remove('placeholder-text');
        hideValidGlow();
        if (enterBtn) enterBtn.hidden = true;
        wasValid = false;
      }
    }

    input.addEventListener('focus', function() {
      hideValidGlow();
      // Keep wasValid in sync so we don't replay animation
      wasValid = isValidEmail(input.value);
      updateState();
    });

    input.addEventListener('input', function() {
      updateState();
    });

    input.addEventListener('blur', function() {
      if (input.value === '') {
        isPlaceholder = true;
        hideValidGlow();
        input.classList.add('placeholder-text');
        if (enterBtn) enterBtn.hidden = true;
        wasValid = false;
      } else if (isValidEmail(input.value)) {
        showValidGlow();
        if (enterBtn) enterBtn.hidden = false;
        wasValid = true;
      }
    });

    if (wrapper) {
      wrapper.addEventListener('click', function(e) {
        if (e.target !== input) input.focus();
      });
    }

    input.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && isValidEmail(input.value)) {
        e.preventDefault();
        submit();
      }
    });

    if (enterBtn) {
      enterBtn.addEventListener('click', function() {
        if (isValidEmail(input.value)) submit();
      });
    }

    function submit() {
      var email = input.value;
      if (isPlaceholder || !isValidEmail(email)) {
        updateState();
        return;
      }

      if (wrapper) {
        wrapper.style.transition = 'opacity 0.25s ease';
        wrapper.style.opacity = '0';
      }
      setTimeout(function() {
        if (wrapper) wrapper.style.display = 'none';
        if (messageEl) {
          showAnimatedMessage(window.i18n ? window.i18n.t('subscribe.subscribe.loading') : 'Storing at the speed of light');
        }
      }, 250);

      fetch('https://lefos.com/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email,
          segmentSlug: 'earendil-newsletter'
        })
      })
      .then(function(response) {
        if (!response.ok) {
          throw new Error('subscribe_failed');
        }
        return response.json().catch(function() { return { ok: true }; });
      })
      .then(function(payload) {
        if (!payload || payload.ok !== true) {
          throw new Error('subscribe_failed');
        }
        showAnimatedMessage(window.i18n ? window.i18n.t('subscribe.subscribe.success') : 'Welcome aboard');
      })
      .catch(function() {
        showAnimatedMessage(window.i18n ? window.i18n.t('subscribe.subscribe.error') : 'Something went wrong');
        setTimeout(function() {
          if (wrapper) {
            wrapper.style.display = '';
            wrapper.style.opacity = '1';
          }
          if (messageEl) {
            messageEl.hidden = true;
            messageEl.classList.remove('valid');
          }
          updateState();
        }, 2000);
      });
    }

    function showAnimatedMessage(text) {
      if (!messageEl) return;
      messageEl.textContent = text;
      messageEl.classList.remove('valid');
      void messageEl.offsetWidth; // Force reflow to restart animation
      messageEl.classList.add('valid');
      messageEl.hidden = false;
    }

    // Initialize
    updateState();

    // Auto-focus the email input
    input.focus();
  }

  initUpdatesForm();
  document.body.addEventListener('htmx:afterSettle', initUpdatesForm);
})();

// Reveal ◊-delimited chunks in marked code blocks as each block enters the
// viewport. CSS owns the fade and stagger; JavaScript only toggles visibility.
(function() {
  var codeRevealObserver = null;

  function revealCodeBlock(codeBlock) {
    codeBlock.classList.add('is-revealed');
    if (codeRevealObserver) codeRevealObserver.unobserve(codeBlock);
  }

  function getCodeRevealObserver() {
    if (codeRevealObserver || typeof IntersectionObserver !== 'function') {
      return codeRevealObserver;
    }

    codeRevealObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) revealCodeBlock(entry.target);
      });
    }, {
      threshold: 0.2,
      rootMargin: '0px 0px -8% 0px'
    });

    return codeRevealObserver;
  }

  function initCodeReveals() {
    document.querySelectorAll('[data-code-reveal]').forEach(function(codeBlock) {
      if (codeBlock.dataset.revealInitialized) return;
      codeBlock.dataset.revealInitialized = 'true';
      codeBlock.classList.add('is-reveal-ready');

      var observer = getCodeRevealObserver();
      if (observer) {
        observer.observe(codeBlock);
      } else {
        revealCodeBlock(codeBlock);
      }
    });
  }

  initCodeReveals();
  document.body.addEventListener('htmx:afterSettle', initCodeReveals);
})();

// Replay a condensed Pi session in a terminal-like panel, the way Pi's TUI
// draws it: the prompt is typed into the editor, the codemode script streams
// in, its nested tool calls tick through, and the answer follows. The figure
// carries a plain-text transcript that stays in place without JavaScript and
// in feeds; the replay data comes from the JSON file named by the attribute.
(function() {
  var SPINNER = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
  var CALL_PREVIEW_COUNT = 8;
  var CANCELLED = {};
  var replayObserver = null;

  function node(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  }

  function formatDuration(ms) {
    return ms < 1000 ? Math.round(ms) + 'ms' : (ms / 1000).toFixed(1) + 's';
  }

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function PiReplay(figure, data) {
    this.figure = figure;
    this.data = data;
    this.run = 0;
    this.spinnerTimer = null;
    this.followOutput = true;
    this.scriptLength = data.script.reduce(function(sum, token) {
      return sum + token[1].length;
    }, 0);
    this.build();
  }

  PiReplay.prototype.build = function() {
    var self = this;
    var root = node('div', 'pi-replay__terminal');
    root.setAttribute('aria-hidden', 'true');

    this.chat = node('div', 'pi-replay__chat');
    this.status = node('div', 'pi-replay__status');
    this.statusSpinner = node('span', 'pi-replay__spinner');
    this.status.appendChild(this.statusSpinner);
    this.status.appendChild(node('span', 'pi-replay__muted', ' Working... (esc to abort)'));

    var editor = node('div', 'pi-replay__editor');
    this.editorText = node('span', 'pi-replay__editor-text');
    editor.appendChild(this.editorText);
    editor.appendChild(node('span', 'pi-replay__cursor', ' '));

    var footer = node('div', 'pi-replay__footer');
    footer.appendChild(node('span', null, this.data.cwd));
    footer.appendChild(node('span', null, this.data.model));

    root.appendChild(this.chat);
    root.appendChild(this.status);
    root.appendChild(editor);
    root.appendChild(footer);

    this.button = node('button', 'pi-replay__button', 'Skip');
    this.button.type = 'button';
    this.button.addEventListener('click', function() {
      if (self.playing) {
        self.showFinal();
      } else {
        self.play();
      }
    });

    this.chat.addEventListener('scroll', function() {
      var distance = self.chat.scrollHeight - self.chat.scrollTop - self.chat.clientHeight;
      self.followOutput = distance < 24;
    }, { passive: true });

    var fallback = this.figure.querySelector('.pi-replay__fallback');
    if (fallback) fallback.hidden = true;
    var caption = this.figure.querySelector('figcaption');
    this.figure.insertBefore(root, caption || null);
    (caption || this.figure).appendChild(this.button);
    this.figure.classList.add('is-ready');
  };

  PiReplay.prototype.scrollToEnd = function() {
    if (this.followOutput) this.chat.scrollTop = this.chat.scrollHeight;
  };

  PiReplay.prototype.setWorking = function(isWorking) {
    var self = this;
    this.status.classList.toggle('is-active', isWorking);
    clearInterval(this.spinnerTimer);
    this.spinnerTimer = null;
    if (!isWorking) return;
    var frame = 0;
    this.statusSpinner.textContent = SPINNER[0];
    this.spinnerTimer = setInterval(function() {
      if (!self.figure.isConnected) {
        self.run++;
        self.setWorking(false);
        return;
      }
      frame = (frame + 1) % SPINNER.length;
      self.statusSpinner.textContent = SPINNER[frame];
    }, 80);
  };

  // Waits unless a newer run (replay or skip) has started in the meantime.
  PiReplay.prototype.wait = function(run, ms) {
    var self = this;
    return new Promise(function(resolve, reject) {
      setTimeout(function() {
        if (run === self.run) resolve(); else reject(CANCELLED);
      }, ms);
    });
  };

  PiReplay.prototype.frame = function(run) {
    var self = this;
    return new Promise(function(resolve, reject) {
      window.requestAnimationFrame(function(now) {
        if (run === self.run) resolve(now); else reject(CANCELLED);
      });
    });
  };

  PiReplay.prototype.reset = function() {
    this.chat.textContent = '';
    this.editorText.textContent = '';
    this.followOutput = true;
    this.tool = null;
    this.setWorking(false);
  };

  PiReplay.prototype.addUser = function() {
    this.chat.appendChild(node('div', 'pi-replay__user', this.data.prompt));
  };

  PiReplay.prototype.addIntro = function() {
    var intro = node('div', 'pi-replay__assistant');
    this.chat.appendChild(intro);
    return intro;
  };

  PiReplay.prototype.addTool = function() {
    var box = node('div', 'pi-replay__tool is-pending');
    box.appendChild(node('div', 'pi-replay__tool-title', 'codemode'));
    var code = node('pre', 'pi-replay__code');
    var calls = node('div', 'pi-replay__calls');
    var output = node('pre', 'pi-replay__output');
    calls.hidden = true;
    output.hidden = true;
    box.appendChild(code);
    box.appendChild(calls);
    box.appendChild(output);
    this.chat.appendChild(box);
    this.tool = { box: box, code: code, calls: calls, output: output };
  };

  // Streams the highlighted script up to `count` characters.
  PiReplay.prototype.renderScript = function(count) {
    var code = this.tool.code;
    code.textContent = '';
    var remaining = count;
    for (var i = 0; i < this.data.script.length && remaining > 0; i++) {
      var token = this.data.script[i];
      var text = token[1].length > remaining ? token[1].slice(0, remaining) : token[1];
      remaining -= text.length;
      if (token[0]) {
        code.appendChild(node('span', 'pi-replay__syn-' + token[0], text));
      } else {
        code.appendChild(document.createTextNode(text));
      }
    }
  };

  // Mirrors the codemode renderer: the most recent nested calls with their
  // status, and a count of the earlier ones that scrolled out.
  PiReplay.prototype.renderCalls = function(simTime) {
    var calls = this.data.calls;
    var started = 0;
    while (started < calls.length && calls[started].t <= simTime) started++;
    var container = this.tool.calls;
    container.hidden = started === 0;
    container.textContent = '';
    var first = Math.max(0, started - CALL_PREVIEW_COUNT);
    if (first > 0) {
      container.appendChild(node('div', 'pi-replay__muted',
        '... (' + first + ' earlier calls, ctrl+o to expand)'));
    }
    for (var i = first; i < started; i++) {
      var call = calls[i];
      var done = simTime >= call.t + call.d;
      var line = node('div', 'pi-replay__call');
      line.appendChild(node('span', done ? 'pi-replay__ok' : 'pi-replay__running', done ? '✓' : '…'));
      line.appendChild(document.createTextNode(' ' + call.name + ' '));
      line.appendChild(node('span', 'pi-replay__muted', call.args));
      if (done) line.appendChild(node('span', 'pi-replay__dim', ' ' + formatDuration(call.d)));
      container.appendChild(line);
    }
  };

  PiReplay.prototype.finishTool = function() {
    this.tool.box.classList.remove('is-pending');
    this.tool.box.classList.add('is-success');
    this.tool.output.hidden = false;
    this.tool.output.textContent = this.data.output;
  };

  PiReplay.prototype.addAnswer = function() {
    var answer = node('div', 'pi-replay__assistant pi-replay__answer');
    this.chat.appendChild(answer);
    return answer;
  };

  // Answer blocks are authored markup from the replay JSON, not session text.
  PiReplay.prototype.answerBlock = function(block) {
    var element;
    if (block[0] === 'ul') {
      element = node('ul');
      block[1].forEach(function(item) {
        var li = node('li');
        li.innerHTML = item;
        element.appendChild(li);
      });
    } else {
      element = node('p');
      element.innerHTML = block[1];
    }
    return element;
  };

  PiReplay.prototype.showFinal = function() {
    this.run++;
    this.playing = false;
    this.reset();
    this.addUser();
    this.addIntro().textContent = this.data.intro;
    this.addTool();
    this.renderScript(this.scriptLength);
    this.renderCalls(Infinity);
    this.finishTool();
    var answer = this.addAnswer();
    var self = this;
    this.data.answer.forEach(function(block) {
      answer.appendChild(self.answerBlock(block));
    });
    this.button.textContent = 'Replay';
    this.chat.scrollTop = 0;
  };

  PiReplay.prototype.play = function() {
    var self = this;
    var run = ++this.run;
    this.playing = true;
    this.button.textContent = 'Skip';
    this.reset();
    this.sequence(run).then(function() {
      if (run !== self.run) return;
      self.playing = false;
      self.button.textContent = 'Replay';
    }, function(error) {
      if (error !== CANCELLED) throw error;
    });
  };

  PiReplay.prototype.sequence = async function(run) {
    var data = this.data;
    var i;

    await this.wait(run, 500);
    for (i = 1; i <= data.prompt.length; i++) {
      this.editorText.textContent = data.prompt.slice(0, i);
      await this.wait(run, 18 + (data.prompt[i - 1] === ' ' ? 30 : 0));
    }
    await this.wait(run, 450);
    this.editorText.textContent = '';
    this.addUser();
    this.setWorking(true);
    this.scrollToEnd();

    await this.wait(run, 900);
    var intro = this.addIntro();
    var words = data.intro.split(' ');
    for (i = 1; i <= words.length; i++) {
      intro.textContent = words.slice(0, i).join(' ');
      this.scrollToEnd();
      await this.wait(run, 35);
    }

    await this.wait(run, 400);
    this.addTool();
    var start = await this.frame(run);
    var shown = 0;
    while (shown < this.scriptLength) {
      var now = await this.frame(run);
      shown = Math.min(this.scriptLength, Math.round((now - start) * 0.9));
      this.renderScript(shown);
      this.scrollToEnd();
    }

    // Play the nested calls in simulated time: close to real time at first
    // so the individual calls are readable, then fast-forward.
    await this.wait(run, 300);
    var simTime = 0;
    var last = await this.frame(run);
    var elapsed = 0;
    while (simTime < data.wallMs) {
      var frameTime = await this.frame(run);
      var delta = Math.min(frameTime - last, 50);
      last = frameTime;
      elapsed += delta;
      simTime += delta * Math.min(24, 1 + elapsed / 160);
      this.renderCalls(Math.min(simTime, data.wallMs));
      this.scrollToEnd();
    }

    await this.wait(run, 250);
    this.finishTool();
    this.scrollToEnd();

    await this.wait(run, 900);
    var answer = this.addAnswer();
    for (i = 0; i < data.answer.length; i++) {
      answer.appendChild(this.answerBlock(data.answer[i]));
      this.scrollToEnd();
      await this.wait(run, 320);
    }
    this.setWorking(false);
  };

  function startReplay(figure) {
    var replay = figure.__piReplay;
    if (!replay || replay.started) return;
    replay.started = true;
    if (replayObserver) replayObserver.unobserve(figure);
    if (prefersReducedMotion()) {
      replay.showFinal();
    } else {
      replay.play();
    }
  }

  function getReplayObserver() {
    if (replayObserver || typeof IntersectionObserver !== 'function') return replayObserver;
    replayObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) startReplay(entry.target);
      });
    }, { threshold: 0.45 });
    return replayObserver;
  }

  function initPiReplays() {
    document.querySelectorAll('[data-pi-replay]').forEach(function(figure) {
      if (figure.dataset.replayInitialized) return;
      figure.dataset.replayInitialized = 'true';
      fetch(figure.getAttribute('data-pi-replay'))
        .then(function(response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.json();
        })
        .then(function(data) {
          if (!figure.isConnected) return;
          figure.__piReplay = new PiReplay(figure, data);
          var observer = getReplayObserver();
          if (observer) observer.observe(figure); else startReplay(figure);
        })
        .catch(function() {
          // Keep the static transcript.
        });
    });
  }

  initPiReplays();
  document.body.addEventListener('htmx:afterSettle', initPiReplays);
})();

// Terminal recordings (asciinema). A figure lists its chapters in an <ol>,
// which is the no-JS fallback. With JavaScript, the list becomes an
// asciinema-player with a caption below it: playback pauses at every chapter,
// shows the chapter's caption, and continues after a short countdown. The
// player is only downloaded on pages that embed a recording.
//
// Figures without chapters just play. data-asciicast-loop loops playback, and
// data-asciicast-themes adds a theme picker below the player (see ThemePicker).
(function() {
  var PLAYER_JS = '/static/asciinema-player/asciinema-player.min.js';
  var PLAYER_CSS = '/static/asciinema-player/asciinema-player.css';
  var FONT_FAMILY = "'Commit Mono', ui-monospace, monospace";
  var CHAPTER_PAUSE_MS = 2500;
  var PICK_FADE_MS = 300; // fade when picking a terminal theme
  var playerLoad = null;
  var castObserver = null;

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // htmx's head-support extension makes <head> match each page it navigates
  // to and would drop these injected tags; hx-preserve keeps them.
  function loadPlayerCss() {
    var existing = document.querySelector('link[data-asciinema-player]');
    if (existing) return existing.__loaded;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = PLAYER_CSS;
    link.setAttribute('hx-preserve', 'true');
    link.setAttribute('data-asciinema-player', '');
    link.__loaded = new Promise(function(resolve, reject) {
      link.onload = resolve;
      link.onerror = function(error) {
        link.remove(); // allow a retry
        reject(error);
      };
    });
    document.head.appendChild(link);
    return link.__loaded;
  }

  function loadPlayer() {
    // The player renders unstyled without its CSS, so make sure it is still
    // in <head> even when the script itself is already loaded.
    var css = loadPlayerCss();
    if (playerLoad) {
      return Promise.all([playerLoad, css]).then(function(results) {
        return results[0];
      });
    }
    var js = new Promise(function(resolve, reject) {
      var script = document.createElement('script');
      script.setAttribute('hx-preserve', 'true');
      script.src = PLAYER_JS;
      script.onload = function() { resolve(window.AsciinemaPlayer); };
      script.onerror = reject;
      document.head.appendChild(script);
    });
    // The player measures the font when it is created, so load it first.
    var fonts = document.fonts ? Promise.all([
      document.fonts.load('400 15px "Commit Mono"'),
      document.fonts.load('700 15px "Commit Mono"'),
      document.fonts.load('italic 400 15px "Commit Mono"')
    ]).catch(function() {}) : Promise.resolve();
    playerLoad = Promise.all([js, css, fonts]).then(function(results) {
      return results[0];
    });
    playerLoad.catch(function() { playerLoad = null; });
    return playerLoad;
  }

  function loadThemes(url) {
    if (!url) return Promise.resolve(null);
    return fetch(url).then(function(response) {
      if (!response.ok) throw new Error('Failed to load ' + url);
      return response.json();
    });
  }

  // "1:14.8" -> 74.8
  function parseTime(value) {
    return String(value || '0').split(':').reduce(function(total, part) {
      return total * 60 + parseFloat(part || '0');
    }, 0);
  }

  function node(tag, className) {
    var el = document.createElement(tag);
    el.className = className;
    return el;
  }

  function Cast(figure, list) {
    this.figure = figure;
    this.chapters = list ? Array.prototype.map.call(list.children, function(item) {
      return {
        time: parseTime(item.getAttribute('data-start')),
        label: item.textContent.trim(),
        html: item.innerHTML
      };
    }) : [];
    this.chapter = -1;
    this.timer = null;
    this.player = null;
    this.started = false;
    this.caption = null;

    this.mount = node('div', 'asciicast__player');
    figure.insertBefore(this.mount, figure.firstChild);

    if (this.chapters.length) {
      this.caption = node('figcaption', 'asciicast__caption');
      this.captionText = node('span', 'asciicast__caption-text');
      this.countdown = node('span', 'asciicast__countdown');
      this.countdown.setAttribute('aria-hidden', 'true');
      this.countdown.style.setProperty('--asciicast-pause', CHAPTER_PAUSE_MS + 'ms');
      this.caption.setAttribute('aria-live', 'polite');
      this.caption.appendChild(this.captionText);
      this.caption.appendChild(this.countdown);
      figure.appendChild(this.caption);
    }

    figure.classList.add('is-enhanced');
    this.setChapter(0);
  }

  Cast.prototype.setChapter = function(index) {
    if (!this.chapters.length) return;
    index = Math.max(0, Math.min(index, this.chapters.length - 1));
    if (index === this.chapter) return;
    this.chapter = index;
    this.captionText.innerHTML = this.chapters[index].html;
  };

  Cast.prototype.chapterAt = function(time) {
    var index = 0;
    for (var i = 0; i < this.chapters.length; i++) {
      if (this.chapters[i].time <= time + 0.05) index = i;
    }
    return index;
  };

  Cast.prototype.syncChapter = function() {
    if (!this.chapters.length) return;
    var self = this;
    Promise.resolve(this.player.getCurrentTime()).then(function(time) {
      self.setChapter(self.chapterAt(time || 0));
    });
  };

  // Hold for a moment, with an indicator sliding to the right, then continue.
  Cast.prototype.continueAfterPause = function() {
    var self = this;
    this.cancelCountdown();
    void this.countdown.offsetWidth; // restart the CSS animation
    this.figure.classList.add('is-counting-down');
    this.timer = window.setTimeout(function() {
      self.timer = null;
      self.figure.classList.remove('is-counting-down');
      if (self.figure.isConnected) self.player.play();
    }, CHAPTER_PAUSE_MS);
  };

  Cast.prototype.cancelCountdown = function() {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = null;
    this.figure.classList.remove('is-counting-down');
  };

  Cast.prototype.create = function(AsciinemaPlayer) {
    var self = this;
    var poster = this.figure.getAttribute('data-asciicast-poster');
    var options = {
      fit: 'width',
      theme: 'pi',
      terminalFontFamily: FONT_FAMILY,
      preload: true,
      loop: this.figure.hasAttribute('data-asciicast-loop')
    };
    if (this.chapters.length) {
      options.markers = this.chapters.slice(1).map(function(chapter) {
        return [chapter.time, chapter.label];
      });
      options.pauseOnMarkers = true;
    }
    if (poster) options.poster = 'npt:' + poster;
    this.player = AsciinemaPlayer.create(
      this.figure.getAttribute('data-asciicast'), this.mount, options
    );

    this.player.addEventListener('marker', function(event) {
      self.setChapter(event.index + 1);
      self.continueAfterPause();
    });
    // Manual play, seeking, or a replay after the end: drop any pending
    // countdown and show the caption for wherever playback is now.
    this.player.addEventListener('play', function() {
      self.cancelCountdown();
      self.syncChapter();
    });
    this.player.addEventListener('seeked', function() {
      self.syncChapter();
    });
  };

  Cast.prototype.start = function() {
    if (this.started || !this.player) return;
    this.started = true;
    if (castObserver) castObserver.unobserve(this.figure);
    if (prefersReducedMotion()) return;
    if (this.chapters.length) this.continueAfterPause();
    else this.player.play();
  };

  // Rows of terminal themes below the player. Each theme is a full palette:
  // the terminal's foreground, background and 16 ANSI colors, followed by the
  // colors Pi's system theme generates from them, one 256-color index per
  // Pi color token (scripts/pi-system-themes.mts). The recording draws Pi's
  // tokens in those indices, so switching the palette recolors it like Pi
  // would in that terminal, without interrupting playback. Themes come in
  // display order.
  //
  // The picker follows the page: on a night page it shows a dark theme, on a
  // day page a light one, starting with data.initial and switching when the
  // page does. It remembers the last pick for each appearance.
  function ThemePicker(cast, data) {
    var self = this;
    this.cast = cast;
    this.themes = data.themes;
    this.tokenIndex = {};
    data.tokens.forEach(function(token, index) {
      self.tokenIndex[token] = data.firstTokenIndex + index;
    });
    this.buttons = [];
    this.selected = -1;
    this.chosen = {};
    this.shown = null; // colors on screen: foreground, background, palette
    this.frame = null; // pending fade frame
    ['dark', 'light'].forEach(function(appearance) {
      var name = (data.initial || {})[appearance];
      var index = -1;
      self.themes.forEach(function(theme, i) {
        if (theme.appearance !== appearance) return;
        if (index === -1 || theme.name === name) index = i;
      });
      self.chosen[appearance] = index;
    });

    this.el = node('div', 'asciicast__themes');
    this.el.setAttribute('role', 'radiogroup');
    this.el.setAttribute('aria-label', 'Terminal theme');
    this.label = node('figcaption', 'asciicast__theme-current');
    this.label.setAttribute('aria-hidden', 'true');

    ['dark', 'light'].forEach(function(appearance) {
      var group = node('div', 'asciicast__theme-group');
      self.themes.forEach(function(theme, index) {
        if (theme.appearance === appearance) group.appendChild(self.button(theme, index));
      });
      self.el.appendChild(group);
    });

    // Arrow keys move through all themes, as in a radio group.
    this.el.addEventListener('keydown', function(event) {
      var order = self.buttons.map(function(button) { return Number(button.dataset.index); });
      var position = order.indexOf(self.selected);
      var next = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (position + 1) % order.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (position - 1 + order.length) % order.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = order.length - 1;
      if (next === null) return;
      event.preventDefault();
      self.select(order[next], PICK_FADE_MS);
      self.buttons[next].focus();
    });
    this.el.addEventListener('mouseleave', function() { self.showName(self.selected); });
    this.el.addEventListener('focusout', function() { self.showName(self.selected); });

    cast.figure.appendChild(this.el);
    cast.figure.appendChild(this.label);
    this.followPage();

    // Themes picked in the post's other figures (pi:theme, color-spaces.js),
    // so that every picker shows the same one. Selecting one announces it
    // as asciicast:theme, which those figures ignore for their own theme.
    this.onTheme = function(event) {
      if (!cast.figure.isConnected) {
        document.body.removeEventListener('pi:theme', self.onTheme);
        return;
      }
      var name = event.detail && event.detail.name;
      var index = self.themes.map(function(theme) { return theme.name; }).indexOf(name);
      if (index !== -1 && index !== self.selected) self.select(index, PICK_FADE_MS);
    };
    document.body.addEventListener('pi:theme', this.onTheme);

    // The site switches appearance by toggling theme-night on <body>.
    var observer = new MutationObserver(function() {
      if (!cast.figure.isConnected) {
        observer.disconnect();
        return;
      }
      self.followPage();
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  ThemePicker.prototype.followPage = function() {
    var appearance = document.body.classList.contains('theme-night') ? 'dark' : 'light';
    var current = this.themes[this.selected];
    if (current && current.appearance === appearance) return;
    this.select(this.chosen[appearance], pageFadeMs());
  };

  ThemePicker.prototype.color = function(theme, token) {
    return theme.palette[this.tokenIndex[token]];
  };

  ThemePicker.prototype.button = function(theme, index) {
    var self = this;
    var button = node('button', 'asciicast__theme');
    button.type = 'button';
    button.dataset.index = String(index);
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-label', theme.name);
    button.title = theme.name;
    // A tiny terminal: Pi's accent, text and success colors on the background.
    button.style.setProperty('--swatch-bg', theme.background);
    var swatch = node('span', 'asciicast__swatch');
    ['accent', 'text', 'success'].forEach(function(token) {
      var line = node('span', 'asciicast__swatch-line');
      line.style.background = self.color(theme, token);
      swatch.appendChild(line);
    });
    button.appendChild(swatch);
    button.addEventListener('click', function() { self.select(index, PICK_FADE_MS); });
    button.addEventListener('mouseenter', function() { self.showName(index); });
    button.addEventListener('focus', function() { self.showName(index); });
    this.buttons.push(button);
    return button;
  };

  ThemePicker.prototype.showName = function(index) {
    var theme = this.themes[index];
    if (theme) this.label.textContent = theme.name;
  };

  // Switches to a theme, fading the colors over fadeMs (instantly without).
  ThemePicker.prototype.select = function(index, fadeMs) {
    var theme = this.themes[index];
    if (!theme) return;
    this.selected = index;
    this.chosen[theme.appearance] = index;
    this.buttons.forEach(function(button) {
      var checked = Number(button.dataset.index) === index;
      button.setAttribute('aria-checked', checked ? 'true' : 'false');
      button.tabIndex = checked ? 0 : -1;
    });
    this.showName(index);
    this.cast.figure.dataset.colorBackground = theme.background;
    // The ANSI colors, for visualizations that use a theme's palette slots.
    this.cast.figure.dataset.colorPalette = theme.palette.slice(0, 16).join(' ');
    this.cast.figure.dataset.colorTheme = theme.name;
    this.cast.figure.dispatchEvent(new CustomEvent('asciicast:theme', { bubbles: true }));
    var colors = [theme.foreground, theme.background].concat(theme.palette);
    this.fadeTo(colors, prefersReducedMotion() ? 0 : fadeMs || 0);
  };

  // Fades from the colors on screen to new ones: every animation frame sets a
  // palette mixed in OKLab, so the recording keeps playing while it recolors.
  // A fade that starts during another continues from the colors on screen.
  ThemePicker.prototype.fadeTo = function(colors, duration) {
    var self = this;
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = null;
    if (!this.shown || duration <= 0) {
      this.show(colors);
      return;
    }
    var from = this.shown.map(hexToOklab);
    var to = colors.map(hexToOklab);
    var start = null;
    var step = function(now) {
      if (!self.cast.figure.isConnected) return;
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / duration);
      if (t >= 1) {
        self.frame = null;
        self.show(colors);
        return;
      }
      // The page's theme easing, cubic-bezier(1/3, 0, 2/3, 1), is smoothstep.
      var eased = t * t * (3 - 2 * t);
      self.show(from.map(function(a, i) {
        var b = to[i];
        return oklabToHex([
          a[0] + (b[0] - a[0]) * eased,
          a[1] + (b[1] - a[1]) * eased,
          a[2] + (b[2] - a[2]) * eased
        ]);
      }));
      self.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  };

  // colors: foreground, background, then the palette.
  ThemePicker.prototype.show = function(colors) {
    this.shown = colors;
    this.cast.mount.style.background = colors[1];
    this.cast.player.setTheme({
      foreground: colors[0],
      background: colors[1],
      palette: colors.slice(2)
    });
  };

  function srgbToLinear(channel) {
    var value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  }

  function linearToSrgb(value) {
    var srgb = value <= 0.0031308 ? value * 12.92 : 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, srgb)) * 255);
  }

  function hexToOklab(hex) {
    var value = parseInt(hex.slice(1), 16);
    var r = srgbToLinear((value >> 16) & 255);
    var g = srgbToLinear((value >> 8) & 255);
    var b = srgbToLinear(value & 255);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    ];
  }

  function oklabToHex(lab) {
    var l = Math.pow(lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2], 3);
    var m = Math.pow(lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2], 3);
    var s = Math.pow(lab[0] - 0.0894841775 * lab[1] - 1.2914855480 * lab[2], 3);
    var rgb = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    ];
    return '#' + rgb.map(function(channel) {
      return (linearToSrgb(channel) | 256).toString(16).slice(1);
    }).join('');
  }

  // How long the page takes to fade between day and night (styles.css).
  function pageFadeMs() {
    var value = getComputedStyle(document.body).getPropertyValue('--theme-transition-duration').trim();
    var ms = parseFloat(value) * (/ms$/.test(value) ? 1 : 1000);
    return isFinite(ms) ? ms : 900;
  }

  function getCastObserver() {
    if (castObserver || typeof IntersectionObserver !== 'function') return castObserver;
    castObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting && entry.target.__asciicast) {
          entry.target.__asciicast.start();
        }
      });
    }, { threshold: 0.6 });
    return castObserver;
  }

  function initAsciicasts() {
    document.querySelectorAll('[data-asciicast]').forEach(function(figure) {
      if (figure.dataset.asciicastInitialized) return;
      var list = figure.querySelector('.asciicast__chapters');
      if (list && !list.children.length) return;
      figure.dataset.asciicastInitialized = 'true';
      var cast = new Cast(figure, list);
      Promise.all([loadPlayer(), loadThemes(figure.getAttribute('data-asciicast-themes'))])
        .then(function(results) {
          if (!figure.isConnected) return;
          cast.create(results[0]);
          // Without its palettes, a recording made for them shows wrong colors,
          // so a failed theme load falls back like a failed player load.
          if (results[1]) new ThemePicker(cast, results[1]);
          figure.__asciicast = cast;
          figure.dispatchEvent(new CustomEvent('asciicast:ready', { bubbles: true }));
          var observer = getCastObserver();
          if (observer) observer.observe(figure); else cast.start();
        })
        .catch(function() {
          // Fall back to the chapter list or fallback text.
          figure.classList.remove('is-enhanced');
          cast.mount.remove();
          if (cast.caption) cast.caption.remove();
        });
    });
  }

  initAsciicasts();
  document.body.addEventListener('htmx:afterSettle', initAsciicasts);
})();

// Rotatable color spaces, <figure data-color-space>, and Pi's lightness
// curves, <figure data-lightness-curves> (color-spaces.js). The script is
// only downloaded on pages that have one.
(function() {
  var loading = false;

  function loadColorSpaces() {
    if (loading || !document.querySelector('[data-color-space], [data-lightness-curves]')) return;
    loading = true;
    // htmx's head-support extension would drop the injected tag otherwise.
    var script = document.createElement('script');
    script.setAttribute('hx-preserve', 'true');
    script.src = '/static/color-spaces.js';
    script.onerror = function() {
      script.remove(); // allow a retry
      loading = false;
    };
    document.head.appendChild(script);
  }

  loadColorSpaces();
  document.body.addEventListener('htmx:afterSettle', loadColorSpaces);
})();

// WebGL ocean rendering (runs once)
(function() {
if (window.__earendilInitialized) return;
window.__earendilInitialized = true;

const canvas = document.getElementById('canvas');
const logo = document.getElementById('logo');
const themeToggle = document.getElementById('theme-toggle');
const gl = canvas.getContext('webgl2', { antialias: false, depth: false, alpha: false });

const THEME_STORAGE_KEY = 'earendil-theme-mode';
const THEME_MODES = ['auto', 'night', 'day'];
function getThemeLabel(mode) {
  if (window.i18n) {
    var keys = { auto: 'common.theme.auto', night: 'common.theme.dark', day: 'common.theme.light' };
    return window.i18n.t(keys[mode] || keys.auto);
  }
  var fallbacks = { auto: 'AUTO', night: 'DARK', day: 'LIGHT' };
  return fallbacks[mode] || fallbacks.auto;
}

// Quality settings for slower computers. The water is drawn below the canvas
// resolution and upscaled; film grain is always added at full resolution.
const QUALITY_LEVELS = ['low', 'medium', 'high'];
const QUALITY_SETTINGS = {
  low: { waterScale: 0.4, grid: [192, 144] },
  medium: { waterScale: 0.55, grid: [256, 192] },
  high: { waterScale: 0.7, grid: [320, 240] }
};

const MAX_PIXEL_RATIO = 2;
// Low DPI screens need a larger share of their pixels to look sharp.
const LOW_DPI_THRESHOLD = 1.5;
const LOW_DPI_WATER_SCALE = 1.4;
// Shortest time between frames in ms. Skips every other frame at 120 Hz, which
// such slow water does not need, but leaves 60 to 90 Hz displays alone.
const MIN_FRAME_INTERVAL = 10.5;

let currentQuality = 'high';

// Reduced motion keeps the ocean alive as a quiet ambient surface rather than
// freezing it. Apply the same treatment automatically whenever a content-page
// background is present so the ocean is less distracting while reading. Film
// grain is only slowed slightly because it does not create the same sense of
// spatial movement as the waves.
const motionPreferenceQuery = window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;
const REDUCED_MOTION_WAVE_SPEED = 0.15;
const REDUCED_MOTION_GRAIN_SPEED = 0.75;
const AMBIENT_MOTION_SPEED_TRANSITION_DURATION = 3.0;
const CONTENT_PAGE_RENDER_FPS = 15;
const CONTENT_PAGE_RENDER_INTERVAL = 1000 / CONTENT_PAGE_RENDER_FPS;
const CONTENT_PAGE_WATER_SCALE = 0.5;

function isContentPage() {
  return !!document.querySelector('.content-page');
}

// Direct content-page loads begin with slow ambient motion, so they can use the
// reduced resolution from the first frame.
let contentPageResolutionReduced = isContentPage();

function shouldReduceAmbientMotion(contentPage) {
  const userPrefersReducedMotion = motionPreferenceQuery
    ? motionPreferenceQuery.matches
    : false;
  return userPrefersReducedMotion || contentPage;
}

// Adaptive quality settings
const AUTO_QUALITY_FPS_LOW = 28;      // Drop quality if FPS below this
const AUTO_QUALITY_FPS_HIGH = 55;     // Increase quality if FPS above this
const AUTO_QUALITY_SAMPLE_TIME = 2000; // Time window to average FPS (ms)
const AUTO_QUALITY_COOLDOWN = 4000;   // Minimum time between quality changes (ms)
let autoQualityFpsHistory = [];
let lastQualityChangeTime = 0;

function loadThemeMode() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (THEME_MODES.includes(stored)) {
      return stored;
    }
  } catch (error) {
    console.warn('Unable to access localStorage for theme mode.', error);
  }
  return 'auto';
}

let themeMode = loadThemeMode();

const colorSchemeQuery = window.matchMedia
  ? window.matchMedia('(prefers-color-scheme: dark)')
  : null;
let prefersNight = colorSchemeQuery ? colorSchemeQuery.matches : false;

if (colorSchemeQuery) {
  const onSchemeChange = (event) => {
    prefersNight = event.matches;
    applyThemePreference();
  };
  if (colorSchemeQuery.addEventListener) {
    colorSchemeQuery.addEventListener('change', onSchemeChange);
  } else if (colorSchemeQuery.addListener) {
    colorSchemeQuery.addListener(onSchemeChange);
  }
}

function getNightPreference() {
  if (themeMode === 'auto') {
    return prefersNight;
  }
  return themeMode === 'night';
}

function applyThemePreference() {
  const isNight = getNightPreference();
  document.body.classList.toggle('theme-night', isNight);
}

function updateThemeToggle() {
  const valueSpan = themeToggle.querySelector('.value');
  valueSpan.textContent = getThemeLabel(themeMode);
  themeToggle.dataset.mode = themeMode;
  themeToggle.setAttribute('aria-label', window.i18n.t('common.aria.appearanceLabel', { state: getThemeLabel(themeMode) }));
  applyThemePreference();
}

function persistThemeMode() {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeMode);
  } catch (error) {
    console.warn('Unable to persist theme mode.', error);
  }
}

themeToggle.addEventListener('click', () => {
  const currentIndex = THEME_MODES.indexOf(themeMode);
  const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % THEME_MODES.length;
  themeMode = THEME_MODES[nextIndex];
  persistThemeMode();
  updateThemeToggle();
});

// Update theme toggle when language changes
window.addEventListener('languagechange', updateThemeToggle);

// Initial update (with fallback labels)
updateThemeToggle();

// Enable CSS theme interpolation only after the initial preference is applied,
// so a stored dark preference does not animate on first paint.
requestAnimationFrame(() => {
  document.body.classList.add('theme-transition-ready');
});

// Update again once i18n is ready (with translated labels)
if (window.i18n) {
  window.i18n.onReady(updateThemeToggle);
}



// Keep in sync with --theme-transition-duration in styles.css.
const THEME_FADE_DURATION = 900;
let nightBlend = getNightPreference() ? 1.0 : 0.0;
let nightFadeStart = null;
let nightFadeFrom = nightBlend;
let nightFadeTo = nightBlend;

function easeInOut(t) {
  return t * t * (3.0 - 2.0 * t);
}

// The horizon sits on this line, as a fraction of the canvas height from its
// bottom edge, and the hero text is anchored just above it. The camera tilt is
// derived from it, so the text and the rendered horizon cannot drift apart.
const HERO_ANCHOR_FROM_BOTTOM = 0.394309;

let lastHeroAnchorFromBottom = null;
let heroAnchorGeometry = null;
let observedHeroAnchorHero = null;

const heroAnchorResizeObserver = typeof ResizeObserver === 'function'
  ? new ResizeObserver(function() {
      syncHeroAnchorPosition(true);
    })
  : null;

if (heroAnchorResizeObserver) {
  heroAnchorResizeObserver.observe(canvas);
}

function measureHeroAnchorGeometry() {
  const hero = document.querySelector('.home-hero');

  if (heroAnchorResizeObserver && hero !== observedHeroAnchorHero) {
    if (observedHeroAnchorHero) {
      heroAnchorResizeObserver.unobserve(observedHeroAnchorHero);
    }
    if (hero) {
      heroAnchorResizeObserver.observe(hero);
    }
    observedHeroAnchorHero = hero;
  }

  if (!hero) {
    heroAnchorGeometry = null;
    return;
  }

  const canvasRect = canvas.getBoundingClientRect();
  const heroRect = hero.getBoundingClientRect();
  if (!canvasRect.height || !heroRect.height) {
    heroAnchorGeometry = null;
    return;
  }

  heroAnchorGeometry = {
    canvasBottom: canvasRect.bottom,
    canvasHeight: canvasRect.height,
    heroBottom: heroRect.bottom
  };
}

function syncHeroAnchorPosition(refreshGeometry) {
  if (refreshGeometry || !heroAnchorGeometry) {
    measureHeroAnchorGeometry();
  }
  if (!heroAnchorGeometry) return;

  const anchorY = heroAnchorGeometry.canvasBottom -
    heroAnchorGeometry.canvasHeight * HERO_ANCHOR_FROM_BOTTOM;
  const anchorFromHeroBottom = heroAnchorGeometry.heroBottom - anchorY;

  if (lastHeroAnchorFromBottom === null ||
      Math.abs(anchorFromHeroBottom - lastHeroAnchorFromBottom) >= 0.1) {
    document.documentElement.style.setProperty(
      '--hero-anchor-from-bottom',
      anchorFromHeroBottom.toFixed(2) + 'px'
    );
    lastHeroAnchorFromBottom = anchorFromHeroBottom;
  }
}

// Re-measure after HTMX replaces the page.
document.body.addEventListener('htmx:afterSettle', function() {
  requestAnimationFrame(function() {
    syncHeroAnchorPosition(true);
  });
});

function updateNightBlend(time) {
  const desired = getNightPreference() ? 1.0 : 0.0;
  if (desired !== nightFadeTo) {
    nightFadeFrom = nightBlend;
    nightFadeTo = desired;
    nightFadeStart = time;
  }

  if (nightFadeStart !== null) {
    const progress = Math.min((time - nightFadeStart) / THEME_FADE_DURATION, 1);
    const eased = easeInOut(progress);
    nightBlend = nightFadeFrom + (nightFadeTo - nightFadeFrom) * eased;
    if (progress >= 1) {
      nightFadeStart = null;
      nightBlend = nightFadeTo;
    }
  } else {
    nightBlend = nightFadeTo;
  }

  return nightBlend;
}

const MAX_RIPPLES = 10;

const LOGO_FADE_DELAY = 150;
const LOGO_FADE_DURATION = 900;
const LOGO_FADE_TARGET = 0.85;

// Logo fade-in animation (skip if not on home page)
function revealPage() {
  if (document.body.classList.contains('skip-intro')) {
    // Non-home page: show immediately
    document.body.classList.add('loaded');
  } else {
    // Home page: fade in
    setTimeout(() => {
      const fadeDuration = LOGO_FADE_DURATION / 1000;
      logo.style.transition = `opacity ${fadeDuration}s ease`;
      logo.style.opacity = `${LOGO_FADE_TARGET}`;
      const logoLinks = document.querySelector('.logo-links');
      if (logoLinks) {
        logoLinks.style.transition = `opacity ${fadeDuration}s ease`;
        logoLinks.style.opacity = `${LOGO_FADE_TARGET}`;
      }
      // Mark body as loaded so HTMX swaps don't restart animation
      setTimeout(() => {
        document.body.classList.add('loaded');
      }, fadeDuration * 1000);
    }, LOGO_FADE_DELAY);
  }
}

// The ocean is an FFT simulation (Tessendorf) drawn as a displaced mesh. A wave
// spectrum is turned into tiling maps of displacement and slope, which moves
// water sideways as well as up and gives the short, pointed crests that a plain
// height field cannot have.

// The camera looks out over the water to the horizon, which lands exactly on
// HERO_ANCHOR_FROM_BOTTOM. A positive tilt looks up.
const OCEAN_CAMERA_DEPTH = 2.2;
const OCEAN_CAMERA_TILT = Math.atan((1 - 2 * HERO_ANCHOR_FROM_BOTTOM) / OCEAN_CAMERA_DEPTH);
const OCEAN_CAMERA_HEIGHT = 16;
// The mesh stops this far (in radians) below the horizon, a fraction of a pixel.
// The composite pass closes the gap and draws the horizon as a sharp line.
const OCEAN_HORIZON_GAP = 0.0003;

// Wave time runs slower than the clock, which makes the swell feel heavy.
const OCEAN_TIME_SCALE = 0.7;
const OCEAN_TIME_OFFSET = 40;
// All waves repeat after this many seconds of wave time. It keeps the phases
// small enough for 32-bit floats, however long the page stays open.
const OCEAN_LOOP = 1200;
// The sea is only simulated 15 times a second and blended in between. Even the
// smallest chop loses under 1% of its height to this. The step is in wave time,
// so slowed-down motion simulates less often too.
const OCEAN_STEP = OCEAN_TIME_SCALE / 15;

// Swell, chop and ripples. Tile sizes in metres are unrelated so the repetition
// does not line up. The first two layers stay well below the resolution of their
// maps; ripples are too small to move the mesh and only contribute slopes.
const OCEAN_TILES = [617, 83, 11.3];
const OCEAN_MAP_SIZES = [128, 128, 256];
const OCEAN_LAYER_LIMITS = [
  0,
  2 * Math.PI / 83 * 5.5,
  2 * Math.PI / 11.3 * 5.5,
  Infinity
];
const OCEAN_PEAK_LENGTH = 60;
const OCEAN_RMS_HEIGHT = 0.022 * OCEAN_PEAK_LENGTH;
const OCEAN_CHOP = 1.4;

// Where a place on the calm sea appears, from 0 to 1 across and up the screen,
// and how far it is in front of the camera.
function projectWater(x, z, cameraHeight, aspect) {
  const c = Math.cos(OCEAN_CAMERA_TILT);
  const n = Math.sin(OCEAN_CAMERA_TILT);
  const depth = c * z - n * cameraHeight;
  return {
    x: 0.5 + x * OCEAN_CAMERA_DEPTH / depth / aspect / 2,
    y: 0.5 - (c * cameraHeight + n * z) * OCEAN_CAMERA_DEPTH / depth / 2,
    depth
  };
}

function getOceanView(aspect) {
  // Narrow screens step back, otherwise a single wave fills a phone.
  const height = OCEAN_CAMERA_HEIGHT * Math.sqrt(Math.max(1, 1.6 / aspect));
  // Extend the mesh past the frame only as far as the tallest crests reach.
  const crest = 4.6 * OCEAN_RMS_HEIGHT;
  const down = Math.atan(1 / OCEAN_CAMERA_DEPTH) - OCEAN_CAMERA_TILT;
  const bottomAngle = Math.atan(Math.tan(down) * height / (height - crest));
  const halfWidth = height / Math.sin(down) * aspect / OCEAN_CAMERA_DEPTH;
  return {
    height,
    bottom: -OCEAN_CAMERA_DEPTH * Math.tan(bottomAngle + OCEAN_CAMERA_TILT),
    top: -OCEAN_CAMERA_DEPTH * Math.tan(OCEAN_HORIZON_GAP + OCEAN_CAMERA_TILT),
    overscan: 1.02 + crest * OCEAN_CHOP / halfWidth
  };
}

// Relative energy of the wave with wave vector (kx, kz).
function oceanSpectrum(kx, kz) {
  const k = Math.hypot(kx, kz);
  const ratio = k / (2 * Math.PI / OCEAN_PEAK_LENGTH);
  const energy = Math.exp(-1.25 / ratio ** 2) / k ** 4 * Math.max(1, ratio) ** -0.7;
  const peak = 1 + 1.6 * Math.exp(-((ratio - 1) ** 2) / 0.12);
  // Two crossing wave systems coming towards the viewer build short, pyramidal
  // crests. Waves lose their direction as they get shorter.
  const angle = Math.atan2(kx, -kz);
  const power = 11 / (1 + 0.25 * Math.log2(1 + ratio));
  const lobe = (center) => Math.max(0, Math.cos((angle - center) / 2)) ** power;
  const direction = lobe(0.625) + 0.75 * lobe(-0.65);
  const ripples = 1 + 4 * Math.min(1, Math.max(0, Math.log2(ratio / 6) / 3));
  return energy * peak * direction * ripples;
}

function oceanRandom(seed) {
  return function() {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Random starting amplitudes for every wave of every layer, plus the variance of
// the slopes in each layer, which becomes roughness where waves are sub-pixel.
function buildOceanSpectrum() {
  let total = 0;
  const layers = OCEAN_TILES.map((tile, layer) => {
    const size = OCEAN_MAP_SIZES[layer];
    const dk = 2 * Math.PI / tile;
    const re = new Float32Array(size * size);
    const im = new Float32Array(size * size);
    let slope = 0;
    for (let nz = 1 - size / 2; nz < size / 2; nz++) {
      for (let nx = 1 - size / 2; nx < size / 2; nx++) {
        const kx = nx * dk;
        const kz = nz * dk;
        const k = Math.hypot(kx, kz);
        if (k === 0 || k < OCEAN_LAYER_LIMITS[layer] || k >= OCEAN_LAYER_LIMITS[layer + 1]) continue;
        const energy = oceanSpectrum(kx, kz) * dk * dk;
        total += 2 * energy;
        slope += 2 * energy * k * k;
        const random = oceanRandom((nx + 512) * 4099 + (nz + 512) * 131071 + layer * 7919);
        random();
        const radius = Math.sqrt(-Math.log(1 - random()) * energy);
        const phase = 2 * Math.PI * random();
        const i = ((nz + size) % size) * size + (nx + size) % size;
        re[i] = radius * Math.cos(phase);
        im[i] = radius * Math.sin(phase);
      }
    }
    return { size, re, im, slope };
  });

  const scale = OCEAN_RMS_HEIGHT / Math.sqrt(total);
  return layers.map(({ size, re, im, slope }) => {
    // Every texel holds a wave and the conjugate of its opposite.
    const data = new Float32Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        const mirror = ((size - y) % size) * size + (size - x) % size;
        data[i * 4 + 0] = re[i] * scale;
        data[i * 4 + 1] = im[i] * scale;
        data[i * 4 + 2] = re[mirror] * scale;
        data[i * 4 + 3] = -im[mirror] * scale;
      }
    }
    return { size, data, slopeVariance: slope * scale * scale };
  });
}

function glslFloat(value) {
  const text = String(Number(value.toPrecision(9)));
  return /[.eE]/.test(text) ? text : text + '.0';
}

const GLSL_FULLSCREEN = `
  void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  }
`;

const GLSL_COMPLEX = `
  vec2 mul(vec2 p, vec2 q) { return vec2(p.x * q.x - p.y * q.y, p.x * q.y + p.y * q.x); }
  vec4 mul(vec4 p, vec2 q) { return vec4(mul(p.xy, q), mul(p.zw, q)); }
  vec2 i(vec2 p) { return vec2(-p.y, p.x); }
`;

const GLSL_CAMERA = `
  uniform vec2 u_resolution;
  uniform float u_cameraHeight;
  const float DEPTH = ${glslFloat(OCEAN_CAMERA_DEPTH)};
  const float TILT_COS = ${glslFloat(Math.cos(OCEAN_CAMERA_TILT))};
  const float TILT_SIN = ${glslFloat(Math.sin(OCEAN_CAMERA_TILT))};
  const float CHOP = ${glslFloat(OCEAN_CHOP)};
  const float HORIZON = ${glslFloat(HERO_ANCHOR_FROM_BOTTOM)};
  const vec3 TILES = vec3(${OCEAN_TILES.map(glslFloat).join(', ')});
  const vec3 MAP_SIZES = vec3(${OCEAN_MAP_SIZES.map(glslFloat).join(', ')});

  vec3 rayFor(vec2 ndc) {
    vec3 p = vec3(ndc.x * u_resolution.x / u_resolution.y, ndc.y, DEPTH);
    return normalize(vec3(p.x, TILT_COS * p.y + TILT_SIN * p.z, TILT_COS * p.z - TILT_SIN * p.y));
  }

  // Low over the horizon, behind everything in view.
  const vec3 MOON = normalize(vec3(-0.35, 0.28, 1.0));

  // Place on the water, model scale (zero when absent), heading.
  uniform vec4 u_shipPose;
  // Direction of travel on the water, and how strong the wake is.
  uniform vec3 u_shipCourse;
  vec2 shipHeading() {
    return vec2(cos(u_shipPose.w), sin(u_shipPose.w));
  }
  vec2 shipCenter() {
    return u_shipPose.xy;
  }

  vec4 projectWorld(vec3 world) {
    world.y -= u_cameraHeight;
    vec3 view = vec3(world.x, TILT_COS * world.y - TILT_SIN * world.z, TILT_SIN * world.y + TILT_COS * world.z);
    float near = u_cameraHeight * 0.2;
    float far = u_cameraHeight * 2.0 / ${glslFloat(OCEAN_HORIZON_GAP)};
    return vec4(
      view.x * DEPTH * u_resolution.y / u_resolution.x,
      view.y * DEPTH,
      (view.z * (far + near) - 2.0 * far * near) / (far - near),
      view.z
    );
  }

  // Overcast and brightest at the horizon by day. The night sky is nearly even
  // and slightly darker towards the horizon.
  vec3 skyColor(float y, float night) {
    float h = max(y, 0.0);
    vec3 day = mix(vec3(0.89, 0.888, 0.872), vec3(0.75, 0.752, 0.745), smoothstep(0.0, 0.45, h));
    vec3 dark = mix(vec3(0.062, 0.065, 0.074), vec3(0.078, 0.082, 0.094), smoothstep(0.0, 0.5, h));
    return mix(day, dark, night);
  }

  // Rings from clicks on the water: (x, z, birth time, amplitude).
  uniform vec4 u_ripples[${MAX_RIPPLES}];
  uniform int u_rippleCount;
  uniform float u_rippleTime;
  const float RIPPLE_FREQUENCY = 0.42;

  // Returns the slope in xy and the height in z.
  vec3 ripples(vec2 position) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < u_rippleCount; i++) {
      vec4 ripple = u_ripples[i];
      float age = u_rippleTime - ripple.z;
      vec2 offset = position - ripple.xy;
      float dist = length(offset);
      float phase = dist * RIPPLE_FREQUENCY - age * 3.2;
      float height = ripple.w * exp(-0.45 * age - 0.017 * dist) * smoothstep(0.0, 0.3, age);
      sum += height * vec3(offset / max(dist, 0.01) * RIPPLE_FREQUENCY * cos(phase), sin(phase));
    }
    return sum;
  }

  // What the ship adds to the sea, in the same terms as the simulated waves,
  // so that both take the same shape and catch the same light.
  struct Wake {
    float height;
    vec2 slope;
    vec2 shift; // sideways, which sharpens the crests
    vec3 stretch; // derivatives of the shift: xx, zz, xz
  };

  // The V of waves behind a point moving over deep water, after Kelvin. At
  // each place two wave trains are left standing: one running after the ship,
  // and shorter ones that fan out to the sides. Place is measured behind the
  // point and to its side, and track turns it back into the world. Waves are
  // averaged over a footprint given by two vectors on the water.
  const float WAKE_FREQUENCY = 0.4;
  const float WAKE_STEEPNESS = 0.6;
  void addWake(inout Wake wake, vec2 place, mat2 track, vec2 across, vec2 along, float strength, float wobble) {
    if (place.x <= 0.0) return;
    float y = max(abs(place.y), 1e-3);
    float t = y / place.x;
    float root = sqrt(max(1.0 - 8.0 * t * t, 0.0));
    // Nothing escapes the V, apart from a soft edge.
    float outside = max(y - 0.3536 * place.x, 0.0);
    strength *= exp(-0.8 * outside * outside) * smoothstep(0.0, 4.0, place.x)
      * inversesqrt(1.0 + 0.04 * place.x) * (1.0 - smoothstep(30.0, 110.0, place.x));
    for (int i = 0; i < 2; i++) {
      float slant = i == 0 ? 2.0 * t / (1.0 + root) : (1.0 + root) / (4.0 * t);
      // Past the edge of the V keep the angle of the waves along the edge.
      slant = outside > 0.0 ? 0.7071 : slant;
      vec2 k = WAKE_FREQUENCY * sqrt(1.0 + slant * slant) * vec2(1.0, -slant);
      float phase = dot(k, vec2(place.x, y)) + (i == 0 ? 0.785 : -0.785) + wobble;
      k.y *= place.y < 0.0 ? -1.0 : 1.0;
      k = track * k;
      float number = length(k);
      vec2 blur = vec2(dot(k, across), dot(k, along));
      // Like in the open sea, long waves are higher but none are much steeper.
      float height = strength * WAKE_STEEPNESS / (number + 0.2) * exp(-0.03 * number * number - 0.18 * dot(blur, blur));
      float crest = height * cos(phase);
      float face = -height * sin(phase);
      wake.height += crest;
      wake.slope += face * k;
      wake.shift += face * k / number;
      wake.stretch -= crest * vec3(k * k, k.x * k.y) / number;
    }
  }

  Wake shipWake(vec2 position, vec2 across, vec2 along) {
    Wake wake = Wake(0.0, vec2(0.0), vec2(0.0), vec3(0.0));
    if (u_shipCourse.z <= 0.0) return wake;
    // The ship makes some leeway, so its wake trails along its course rather
    // than from where the stern points. Seen this low over the water, a true V
    // of 39 degrees closes up to a line, so spread it sideways.
    vec2 center = shipCenter();
    vec2 course = u_shipCourse.xy;
    mat2 track = mat2(-course.x, -course.y, -course.y * 0.5, course.x * 0.5);
    vec2 place = (position - center) * track;
    // The sea it runs through bends and breaks up the pattern.
    vec2 q = position * 0.17;
    float a = sin(q.x + 1.7 * q.y + 0.6 * u_rippleTime);
    float b = sin(2.3 * q.x - 1.1 * q.y - 0.8 * u_rippleTime);
    float strength = u_shipCourse.z * (0.75 + 0.3 * a + 0.3 * b);
    // Bow and stern each start a wave.
    addWake(wake, place + vec2(8.0 * u_shipPose.z, 0.0), track, across, along, strength, 0.7 * b);
    addWake(wake, place - vec2(5.0 * u_shipPose.z, 0.0), track, across, along, -0.7 * strength, 0.7 * a);
    return wake;
  }
`;

const WATER_VERTEX_SHADER = `
  ${GLSL_CAMERA}
  uniform sampler2D u_swell;
  uniform sampler2D u_chop;
  uniform vec3 u_extent; // bottom, top, horizontal overscan
  uniform vec2 u_grid;
  in vec2 position;
  out vec2 v_position;

  void main() {
    // Spread the grid evenly over the screen and project it onto the water.
    vec2 ndc = vec2((position.x * 2.0 - 1.0) * u_extent.z, mix(u_extent.x, u_extent.y, position.y));
    vec3 ray = rayFor(ndc);
    float t = u_cameraHeight / -ray.y;
    vec2 p = ray.xz * t;

    // Filter the displacement to what the grid can represent there.
    float across = 2.0 * u_extent.z * u_resolution.x / u_resolution.y / DEPTH * t / u_grid.x;
    float along = (u_extent.y - u_extent.x) / DEPTH * t / u_grid.y / -ray.y;
    vec3 lod = max(log2(sqrt(across * along) * MAP_SIZES / TILES), 0.0);
    vec3 d = textureLod(u_swell, p / TILES.x, lod.x).xyz + textureLod(u_chop, p / TILES.y, lod.y).xyz;
    Wake wake = shipWake(p, vec2(across, 0.0), vec2(0.0, along));
    d += vec3(ripples(p).z + wake.height, wake.shift);

    v_position = p;
    gl_Position = projectWorld(vec3(p.x + CHOP * d.y, d.x, p.y + CHOP * d.z));
  }
`;

const WATER_FRAGMENT_SHADER = `
  ${GLSL_CAMERA}
  uniform sampler2D u_swell;
  uniform sampler2D u_chop;
  uniform sampler2D u_swellSlopes;
  uniform sampler2D u_chopSlopes;
  uniform sampler2D u_rippleSlopes;
  uniform vec3 u_slopeVariance;
  uniform float u_night;
  uniform vec4 u_textArea; // center, radius
  uniform float u_textAreaStrength;
  uniform sampler2D u_ship;
  uniform vec4 u_shipRect;
  in vec2 v_position;
  out vec4 color;

  // The ship as seen in this patch of water, as light in the units of
  // skyLight, and how much of the sky it hides.
  vec2 shipReflection(vec3 reflected, float sigma) {
    // The ship was drawn mirrored in the calm sea. Follow the reflected ray
    // to a plane standing upright through the ship, and look up where that
    // point lies in the mirror image. A tilted facet bends the ray, which
    // near the horizon stretches the image into long streaks.
    vec2 center = shipCenter();
    vec3 facing = normalize(vec3(center.x, 0.0, center.y));
    float t = dot(vec3(center.x, 0.0, center.y) - vec3(v_position.x, 0.0, v_position.y), facing) / dot(reflected, facing);
    if (reflected.y <= 0.0 || t <= 0.0) return vec2(0.0);
    vec3 hit = vec3(v_position.x, 0.0, v_position.y) + reflected * t;
    vec4 clip = projectWorld(hit * vec3(1.0, -1.0, 1.0));
    vec2 local = (clip.xy / clip.w * 0.5 + 0.5 - u_shipRect.xy) / u_shipRect.zw;
    if (any(greaterThan(abs(local - 0.5), vec2(0.5)))) return vec2(0.0);
    // Waves below the pixel size scatter the ray over a cone.
    float spread = sigma * t / length(hit - vec3(0.0, u_cameraHeight, 0.0));
    float blur = spread * 0.5 * DEPTH / u_shipRect.w * float(textureSize(u_ship, 0).y);
    vec2 ship = textureLod(u_ship, local, log2(max(blur, 1.0))).gb;
    return vec2(ship.x / max(ship.y, 1e-3) / skyColor(0.0, u_night).x, ship.y);
  }

  // Average Fresnel reflection of a surface with the given roughness.
  float fresnel(float c, float sigma) {
    return 0.02 + 0.98 * pow(1.0 - c, 5.0 * exp(-2.69 * sigma)) / (1.0 + 22.7 * pow(sigma, 1.5));
  }

  // Overcast sky by day, a low glow and soft moonlight at night.
  float skyLight(vec3 d) {
    float y = max(d.y, 0.0);
    float day = mix(1.0, 0.62, smoothstep(0.0, 0.9, y)) * (1.0 + 0.16 * d.x);
    float night = 0.10 + 0.9 * exp(-y * 3.2) + 1.1 * pow(max(dot(d, MOON), 0.0), 10.0);
    return mix(day, night, u_night);
  }

  void main() {
    // Near the horizon a pixel covers a long, thin strip of water. Averaging all
    // of it leaves a flat grey band, so only part of the strip is sampled, which
    // keeps the fine streaks of distant waves. The camera stands still, so this
    // does not flicker.
    vec2 dx = dFdx(v_position);
    vec2 dy = dFdy(v_position);
    dy *= min(1.0, 6.0 * length(dx) / max(length(dy), 1e-5));
    vec4 slopes = textureGrad(u_swellSlopes, v_position / TILES.x, dx / TILES.x, dy / TILES.x) +
      textureGrad(u_chopSlopes, v_position / TILES.y, dx / TILES.y, dy / TILES.y);
    slopes.xy += texture(u_rippleSlopes, v_position / TILES.z).xy + ripples(v_position).xy;
    Wake wake = shipWake(v_position, dx, dy);
    slopes += vec4(wake.slope, wake.stretch.xy);
    float twist = CHOP * (texture(u_swell, v_position / TILES.x).w + texture(u_chop, v_position / TILES.y).w + wake.stretch.z);
    vec3 tx = vec3(max(1.0 + CHOP * slopes.z, 0.15), slopes.x, twist);
    vec3 tz = vec3(twist, slopes.y, max(1.0 + CHOP * slopes.w, 0.15));
    vec3 normal = normalize(cross(tz, tx));

    // Waves too small for a pixel turn into roughness instead of vanishing.
    vec2 width = max(fwidth(v_position), vec2(1e-5));
    vec3 lost = clamp(log2(sqrt(width.x * width.y) * MAP_SIZES / TILES) / 7.0, 0.0, 1.0);
    float sigma = sqrt(dot(lost, u_slopeVariance) * 0.5);

    vec2 uv = gl_FragCoord.xy / u_resolution;
    vec3 view = -rayFor(uv * 2.0 - 1.0);
    float facing = dot(normal, view);
    vec3 reflected = reflect(-view, normal);
    vec2 ship = u_shipPose.z > 0.0 ? shipReflection(reflected, sigma) : vec2(0.0);
    reflected.y = abs(reflected.y);
    float sky = mix(skyLight(reflected), ship.x, ship.y);
    float light = fresnel(max(facing, 0.02), sigma) * sky + 0.005;

    // Express light relative to calm water at the same angle. This keeps the
    // tones even down the frame instead of a bright-to-dark ramp.
    float calm = fresnel(view.y, sigma) * skyLight(vec3(-view.x, view.y, -view.z)) + 0.005;
    // Fresnel goes flat on faces turned towards us, so a term linear in slope
    // keeps the ripple texture alive inside the dark masses.
    float stops = 0.42 * log2(light / calm) + 2.6 * (view.y - facing);
    // Far out only the wave faces turned towards us are visible. They mirror the
    // darker sky higher up, so by day the water is darkest right below the horizon. At night it
    // stays a little lighter than the sky, which is what draws the line.
    float grazing = exp(-view.y / 0.035);
    stops = stops * (1.0 - 0.3 * grazing) - mix(1.9, 0.6, u_night) * grazing;
    float tone = 1.0 / (1.0 + exp(-(stops * mix(1.05, 1.35, u_night) + mix(0.9, -0.8, u_night))));

    // Lift the shadows behind dark text, without a visible panel: around the
    // main text, and slightly along the rows of the header and footer.
    vec2 q = (uv - u_textArea.xy) / u_textArea.zw;
    float lift = exp(-dot(q, q) * dot(q, q)) * u_textAreaStrength;
    lift = max(lift, 0.6 * smoothstep(0.2, 0.08, min(uv.y, 1.0 - uv.y)));

    vec3 dayShadow = mix(vec3(0.385, 0.39, 0.378), vec3(0.56, 0.562, 0.552), lift);
    vec3 day = mix(dayShadow, vec3(0.83, 0.826, 0.805), tone);
    vec3 night = mix(vec3(0.062, 0.064, 0.070), vec3(0.47, 0.475, 0.49), tone);
    vec3 water = mix(day, night, u_night);
    // Preserve the wave slope to break up the reflection in the composite.
    color = vec4(water, normal.z * 0.5 + 0.5);
  }
`;

// The sky is drawn here at full resolution so the stars stay crisp, behind the
// water that was rendered below full resolution.
const COMPOSITE_FRAGMENT_SHADER = `
  ${GLSL_CAMERA}
  uniform sampler2D u_water;
  uniform sampler2D u_ship;
  uniform vec4 u_shipRect;
  uniform float u_night;
  uniform float u_grainSeed;
  uniform float u_time;
  out vec4 color;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  // A sparse grid of sub-pixel stars that twinkle slowly. Stars never reach a
  // neighbouring cell, so only the cell containing this pixel is evaluated.
  float stars(vec2 uv) {
    vec2 grid = vec2(40.0, 30.0);
    vec2 cell = floor(uv * grid);
    if (hash(cell) > 0.8) return 0.0;
    vec2 center = (cell + vec2(hash(cell + 0.1), hash(cell + 0.2))) / grid;
    float d = length((uv - center) * u_resolution);
    float size = 0.25 + hash(cell + 0.3) * 0.45;
    if (d >= size) return 0.0;
    float amount = mix(0.1, 0.35, hash(cell + 0.7));
    float flicker = 1.0 + amount * sin(u_time * (0.2 + 0.3 * hash(cell + 0.5)) + 6.28318 * hash(cell + 0.4));
    return smoothstep(size, size * 0.2, d) * flicker * mix(0.6, 1.4, hash(cell + 0.6));
  }

  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = p - cell;
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float layeredNoise(vec2 p, int octaves) {
    float sum = 0.0;
    float weight = 0.5;
    for (int i = 0; i < octaves; i++) {
      sum += weight * noise(p);
      p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3;
      weight *= 0.5;
    }
    return sum / (1.0 - 2.0 * weight);
  }

  // Soft cloud banks on a plane overhead, so they flatten towards the horizon.
  // Returns brightness to add to the sky: grey undersides and lighter gaps.
  float clouds(vec3 ray) {
    vec2 p = ray.xz / (ray.y + 0.14) * vec2(0.8, 1.3) + vec2(u_time * 0.006, 4.0);
    float warp = layeredNoise(p * 0.9 + 31.7, 3);
    float density = layeredNoise(p + vec2(1.6, 0.9) * (warp - 0.5) - vec2(0.0, u_time * 0.002), 5);
    float bank = smoothstep(0.34, 0.72, density);
    // Keep the sky behind the hero text, just above the horizon, calm and bright.
    return mix(0.045, -0.065, bank) * smoothstep(0.03, 0.26, ray.y);
  }

  // Cloth scatters the light that passes through it, so the sea and the
  // horizon behind the sail are out of focus.
  vec3 behindSail(vec2 uv, vec3 sky, float lastRow) {
    vec2 radius = 0.08 * u_shipRect.zw;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 24; i++) {
      float angle = 2.39996 * float(i);
      vec2 p = uv + radius * sqrt((float(i) + 0.5) / 24.0) * vec2(cos(angle), sin(angle));
      float above = clamp((p.y - HORIZON) * u_resolution.y + 0.5, 0.0, 1.0);
      sum += mix(texture(u_water, vec2(p.x, min(p.y, lastRow))).rgb, sky, above);
    }
    return sum / 24.0;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution;
    vec3 ray = rayFor(uv * 2.0 - 1.0);
    vec3 sky = skyColor(ray.y, u_night);
    if (u_night < 1.0 && ray.y > 0.0) {
      sky += clouds(ray) * (1.0 - u_night);
    }
    if (u_night > 0.0 && ray.y > 0.0) {
      sky += vec3(1.0, 0.97, 0.9) * stars(uv) * smoothstep(0.02, 0.12, ray.y) * u_night * 0.8;
    }

    float grain = hash(gl_FragCoord.xy + u_grainSeed) - 0.5;
    // The water is rendered below full resolution. Sampling it no closer to the
    // horizon than its last full rows, and cutting it off here, keeps the edge
    // sharp instead of blending it with the empty rows above.
    float lastRow = HORIZON - 2.0 / float(textureSize(u_water, 0).y);
    vec4 water = texture(u_water, vec2(uv.x, min(uv.y, lastRow)));
    float above = clamp((uv.y - HORIZON) * u_resolution.y + 0.5, 0.0, 1.0);
    vec3 scene = mix(water.rgb, sky, above);
    if (u_shipPose.z > 0.0) {
      vec2 local = (uv - u_shipRect.xy) / u_shipRect.zw;
      // Grey in red, coverage in alpha, and in blue what shines through the sail.
      vec4 ship = texture(u_ship, local);
      scene = scene * (1.0 - ship.a) + ship.r;
      if (ship.b > 0.0) scene += ship.b * behindSail(uv, sky, lastRow);
    }
    color = vec4(scene + grain * mix(0.05, 0.03, u_night), 1.0);
  }
`;

function range(count) {
  return Array.from({ length: count }, (_, i) => i);
}

function glslOutputs(type, count) {
  return range(count).map((i) => `layout(location = ${i}) out ${type} o${i};`).join('\n  ');
}

// Advances the starting amplitudes to a point in time.
function buildEvolveShader(type, outputs, layers, body) {
  return `
  uniform sampler2D ${range(layers).map((i) => `u_input${i}`).join(', ')};
  uniform float u_tiles[${layers}];
  uniform float u_time;
  ${glslOutputs(type, outputs)}
  ${GLSL_COMPLEX}
  const float TAU = 6.28318530718;

  vec2 wave(sampler2D amplitudes, ivec2 texel, vec2 k) {
    // Deep water dispersion, rounded so that every wave repeats after the loop.
    float cycles = floor(sqrt(9.81 * length(k)) * ${glslFloat(OCEAN_LOOP / (2 * Math.PI))} + 0.5);
    float phase = TAU * fract(cycles * (u_time / ${glslFloat(OCEAN_LOOP)}));
    vec2 e = vec2(cos(phase), sin(phase));
    vec4 a = texelFetch(amplitudes, texel, 0);
    return mul(a.xy, vec2(e.x, -e.y)) + mul(a.zw, e);
  }

  // Each complex transform carries two real fields: height and sideways
  // displacement in a, slopes and the stretching of the surface in b.
  void surface(sampler2D amplitudes, ivec2 texel, vec2 k, out vec4 a, out vec4 b) {
    float len = max(length(k), 1e-6);
    vec2 h = wave(amplitudes, texel, k);
    vec2 dx = i(h) * k.x / len;
    vec2 dz = i(h) * k.y / len;
    vec2 dxx = -h * k.x * k.x / len;
    vec2 dzz = -h * k.y * k.y / len;
    vec2 dxz = -h * k.x * k.y / len;
    a = vec4(h + i(dx), dz + i(dxz));
    b = vec4(i(h) * k.x + i(i(h) * k.y), dxx + i(dzz));
  }

  void main() {
    ivec2 texel = ivec2(gl_FragCoord.xy);
    int size = textureSize(u_input0, 0).x;
    vec2 n = vec2(texel - ivec2(greaterThanEqual(texel, ivec2(size / 2))) * size) * TAU;
    ${body}
  }
`;
}

// One step of a Stockham FFT: radix 4, or radix 2 for odd powers of two.
function buildFftShader(type, outputs) {
  const swizzle = type === 'vec2' ? '.xy' : '';
  const read = (i, at) => `texelFetch(u_input${i}, ${at}, 0)${swizzle}`;
  const each = (line) => range(outputs).map(line).join('\n    ');
  return `
  uniform sampler2D ${range(outputs).map((i) => `u_input${i}`).join(', ')};
  uniform int u_done;
  uniform int u_radix;
  uniform bool u_vertical;
  ${glslOutputs(type, outputs)}
  ${GLSL_COMPLEX}

  ivec2 at(ivec2 texel, int n) {
    return u_vertical ? ivec2(texel.x, n) : ivec2(n, texel.y);
  }

  void main() {
    ivec2 texel = ivec2(gl_FragCoord.xy);
    int n = u_vertical ? texel.y : texel.x;
    int span = u_done * u_radix;
    int stride = textureSize(u_input0, 0).x / u_radix;
    int first = (n / span) * u_done + n % u_done;
    float angle = 6.28318530718 * float(n % span) / float(span);
    vec2 w1 = vec2(cos(angle), sin(angle));
    ivec2 t0 = at(texel, first);
    ivec2 t1 = at(texel, first + stride);
    ${each((i) => `o${i} = ${read(i, 't0')} + mul(${read(i, 't1')}, w1);`)}
    if (u_radix == 4) {
      vec2 w2 = mul(w1, w1);
      vec2 w3 = mul(w2, w1);
      ivec2 t2 = at(texel, first + stride * 2);
      ivec2 t3 = at(texel, first + stride * 3);
      ${each((i) => `o${i} += mul(${read(i, 't2')}, w2) + mul(${read(i, 't3')}, w3);`)}
    }
  }
`;
}

function buildBlendShader(type, outputs) {
  const swizzle = type === 'vec2' ? '.xy' : '';
  return `
  uniform sampler2D ${range(outputs).map((i) => `u_from${i}, u_to${i}`).join(', ')};
  uniform float u_mix;
  ${glslOutputs(type, outputs)}
  void main() {
    ivec2 texel = ivec2(gl_FragCoord.xy);
    ${range(outputs).map((i) => `o${i} = mix(texelFetch(u_from${i}, texel, 0)${swizzle}, texelFetch(u_to${i}, texel, 0)${swizzle}, u_mix);`).join('\n    ')}
  }
`;
}

function linkProgram(vertexSource, fragmentSource) {
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2D;
  ${source}`);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.bindAttribLocation(program, 0, 'position');
  gl.linkProgram(program);
  return program;
}

// Asking for the result waits for the compiler.
function finishProgram(program) {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const logs = gl.getAttachedShaders(program).map((shader) => gl.getShaderInfoLog(shader));
    throw new Error([...logs, gl.getProgramInfoLog(program)].filter(Boolean).join('\n') || 'Program linking failed');
  }
  const uniforms = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(program, i).name;
    uniforms[name.replace('[0]', '')] = gl.getUniformLocation(program, name);
  }
  return { program, uniforms };
}

function createProgram(vertexSource, fragmentSource) {
  return finishProgram(linkProgram(vertexSource, fragmentSource));
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

// Lets the GPU get over a slow step before the next one, so that the frames
// it drops do not add up to a visible stop.
async function catchUp() {
  for (let i = 0; i < 6; i++) await nextFrame();
}

// Compiles without holding up the animation, where the browser can tell when
// it is done.
async function createProgramInBackground(vertexSource, fragmentSource) {
  const program = linkProgram(vertexSource, fragmentSource);
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
    await nextFrame();
  }
  return finishProgram(program);
}

function bindTexture(unit, texture, location) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(location, unit);
}

// Throws if the device cannot run it.
function createOcean() {
  // Phones may only offer half floats as render targets, which is enough.
  const fullFloat = gl.getExtension('EXT_color_buffer_float');
  if (!fullFloat && !gl.getExtension('EXT_color_buffer_half_float')) {
    throw new Error('Floating point render targets are not supported');
  }
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');

  function createMap(format, size, filtered) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, filtered ? Math.log2(size) + 1 : 1, format, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtered ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtered ? gl.LINEAR : gl.NEAREST);
    if (filtered && anisotropy) {
      gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }
    return texture;
  }

  function createTarget(format, size, count, filtered) {
    const textures = range(count).map(() => createMap(format, size, filtered));
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    textures.forEach((texture, i) => {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0);
    });
    gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('Ocean render target is not supported');
    }
    return { textures, framebuffer };
  }

  const spectrum = buildOceanSpectrum();
  const amplitudes = spectrum.map(({ size, data }) => {
    const texture = createMap(gl.RGBA32F, size, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, size, size, gl.RGBA, gl.FLOAT, data);
    return texture;
  });
  const slopeVariance = spectrum.map((layer) => layer.slopeVariance);

  function createSimulation({ layers, offset, type, outputs, body }) {
    const size = OCEAN_MAP_SIZES[layers[0]];
    const half = type === 'vec4' ? gl.RGBA16F : gl.RG16F;
    const full = type === 'vec4' ? gl.RGBA32F : gl.RG32F;
    const scratchFormat = fullFloat ? full : half;
    const radixes = Math.log2(size) % 2 ? [2] : [];
    for (let done = radixes[0] || 1; done < size; done *= 4) radixes.push(4);
    return {
      layers,
      offset,
      size,
      radixes,
      index: null,
      evolve: createProgram(GLSL_FULLSCREEN, buildEvolveShader(type, outputs, layers.length, body)),
      fft: createProgram(GLSL_FULLSCREEN, buildFftShader(type, outputs)),
      blend: createProgram(GLSL_FULLSCREEN, buildBlendShader(type, outputs)),
      scratch: [0, 1].map(() => createTarget(scratchFormat, size, outputs, false)),
      states: [0, 1].map(() => createTarget(half, size, outputs, false)),
      result: createTarget(half, size, outputs, true)
    };
  }

  // Swell and chop share every pass. The offset staggers the two simulations so
  // they do not both land on the same frame.
  const surface = createSimulation({
    layers: [0, 1],
    offset: 0,
    type: 'vec4',
    outputs: 4,
    body: `surface(u_input0, texel, n / u_tiles[0], o0, o1);
    surface(u_input1, texel, n / u_tiles[1], o2, o3);`
  });
  const ripple = createSimulation({
    layers: [2],
    offset: 0.5,
    type: 'vec2',
    outputs: 1,
    body: `vec2 k = n / u_tiles[0];
    vec2 h = wave(u_input0, texel, k);
    o0 = i(h) * k.x + i(i(h) * k.y);`
  });

  const water = createProgram(WATER_VERTEX_SHADER, WATER_FRAGMENT_SHADER);
  const composite = createProgram(GLSL_FULLSCREEN, COMPOSITE_FRAGMENT_SHADER);
  const emptyVertexArray = gl.createVertexArray();

  function runSimulation(simulation, time, output) {
    const { layers, radixes, evolve, fft, scratch } = simulation;
    gl.useProgram(evolve.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, scratch[0].framebuffer);
    layers.forEach((layer, i) => bindTexture(i, amplitudes[layer], evolve.uniforms[`u_input${i}`]));
    gl.uniform1fv(evolve.uniforms.u_tiles, layers.map((layer) => OCEAN_TILES[layer]));
    gl.uniform1f(evolve.uniforms.u_time, time % OCEAN_LOOP);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(fft.program);
    let source = 0;
    for (let axis = 0; axis < 2; axis++) {
      gl.uniform1i(fft.uniforms.u_vertical, axis);
      let done = 1;
      radixes.forEach((radix, step) => {
        const isLast = axis === 1 && step === radixes.length - 1;
        gl.bindFramebuffer(gl.FRAMEBUFFER, (isLast ? output : scratch[1 - source]).framebuffer);
        scratch[source].textures.forEach((texture, i) => bindTexture(i, texture, fft.uniforms[`u_input${i}`]));
        gl.uniform1i(fft.uniforms.u_done, done);
        gl.uniform1i(fft.uniforms.u_radix, radix);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        done *= radix;
        source = 1 - source;
      });
    }
  }

  function simulate(time) {
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(emptyVertexArray);
    [surface, ripple].forEach((simulation) => {
      const { size, offset, states, blend, result } = simulation;
      gl.viewport(0, 0, size, size);

      const position = time / OCEAN_STEP + offset;
      const index = Math.floor(position);
      if (index !== simulation.index) {
        const timeOf = (i) => (i - offset) * OCEAN_STEP;
        if (simulation.index === null || index !== simulation.index + 1) {
          runSimulation(simulation, timeOf(index), states[1]);
        }
        states.reverse();
        runSimulation(simulation, timeOf(index + 1), states[1]);
        simulation.index = index;
      }

      gl.useProgram(blend.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, result.framebuffer);
      result.textures.forEach((_, i) => {
        bindTexture(i * 2, states[0].textures[i], blend.uniforms[`u_from${i}`]);
        bindTexture(i * 2 + 1, states[1].textures[i], blend.uniforms[`u_to${i}`]);
      });
      gl.uniform1f(blend.uniforms.u_mix, position - index);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.activeTexture(gl.TEXTURE0);
      result.textures.forEach((texture) => {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.generateMipmap(gl.TEXTURE_2D);
      });
    });
  }

  let grid = null;
  function buildGrid([columns, rows]) {
    if (grid) {
      gl.deleteVertexArray(grid.vertexArray);
      grid.buffers.forEach((buffer) => gl.deleteBuffer(buffer));
    }
    const positions = new Float32Array((columns + 1) * (rows + 1) * 2);
    const indices = new Uint32Array(columns * rows * 6);
    let p = 0;
    let n = 0;
    for (let y = 0; y <= rows; y++) {
      for (let x = 0; x <= columns; x++) {
        positions[p++] = x / columns;
        positions[p++] = y / rows;
        if (x === columns || y === rows) continue;
        const a = y * (columns + 1) + x;
        const b = a + columns + 1;
        indices.set([a, a + 1, b, b, a + 1, b + 1], n);
        n += 6;
      }
    }
    const vertexArray = gl.createVertexArray();
    const buffers = [gl.createBuffer(), gl.createBuffer()];
    gl.bindVertexArray(vertexArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    grid = { vertexArray, buffers, columns, rows, count: n };
  }

  let waterTarget = null;
  function getWaterTarget(width, height) {
    if (waterTarget && waterTarget.width === width && waterTarget.height === height) {
      return waterTarget;
    }
    if (waterTarget) {
      gl.deleteTexture(waterTarget.texture);
      gl.deleteTexture(waterTarget.depth);
      releaseMultisampledWater(waterTarget);
      gl.deleteFramebuffer(waterTarget.framebuffer);
    }
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // A texture, so the ship can test against the waves with filtering.
    const depth = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    waterTarget = { texture, depth, framebuffer, width, height, multisampled: null };
    return waterTarget;
  }

  // Next to the ship and its wake the edges of the waves are easy to see, so
  // they are antialiased while it is out.
  function getMultisampledWater(target) {
    if (!target.multisampled) {
      const framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      const buffers = [
        [gl.COLOR_ATTACHMENT0, gl.RGBA8],
        [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]
      ].map(([attachment, format]) => {
        const buffer = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, target.width, target.height);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attachment, gl.RENDERBUFFER, buffer);
        return buffer;
      });
      target.multisampled = { framebuffer, buffers };
    }
    return target.multisampled.framebuffer;
  }

  function releaseMultisampledWater(target) {
    if (!target.multisampled) return;
    gl.deleteFramebuffer(target.multisampled.framebuffer);
    target.multisampled.buffers.forEach((buffer) => gl.deleteRenderbuffer(buffer));
    target.multisampled = null;
  }

  function draw({ scale, night, grainSeed, rippleTime, antialias }) {
    const width = Math.max(1, Math.round(canvas.width * scale));
    const height = Math.max(1, Math.round(canvas.height * scale));
    const target = getWaterTarget(width, height);
    const view = getOceanView(canvas.width / canvas.height);

    const ship = voyage?.(target, view.height, rippleTime);
    if (voyage && !ship) voyage = null;
    const pose = ship ? ship.pose : NO_SHIP;

    let uniforms = water.uniforms;
    gl.enable(gl.DEPTH_TEST);
    const rings = getRippleUniforms(rippleTime);
    function setSurfaceUniforms(locations) {
      gl.uniform2f(locations.u_resolution, width, height);
      gl.uniform1f(locations.u_cameraHeight, view.height);
      gl.uniform1f(locations.u_night, night);
      gl.uniform4fv(locations.u_shipPose, pose);
      gl.uniform3fv(locations.u_shipCourse, ship ? ship.course : NO_COURSE);
      gl.uniform4fv(locations.u_ripples, rings);
      gl.uniform1i(locations.u_rippleCount, ripples.length);
      gl.uniform1f(locations.u_rippleTime, rippleTime);
      bindTexture(0, surface.result.textures[0], locations.u_swell);
      bindTexture(2, surface.result.textures[2], locations.u_chop);
    }

    // The water reflects the ship, so its mirror image comes first.
    if (ship) ship.reflect(target, setSurfaceUniforms);
    const multisampled = ship || antialias;
    if (!multisampled) releaseMultisampledWater(target);
    const waterFramebuffer = multisampled ? getMultisampledWater(target) : target.framebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, waterFramebuffer);
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(water.program);
    setSurfaceUniforms(uniforms);
    gl.uniform3f(uniforms.u_extent, view.bottom, view.top, view.overscan);
    gl.uniform2f(uniforms.u_grid, grid.columns, grid.rows);
    gl.uniform3fv(uniforms.u_slopeVariance, slopeVariance);
    gl.uniform4fv(uniforms.u_textArea, textArea);
    gl.uniform1f(uniforms.u_textAreaStrength, textAreaStrength);
    bindTexture(1, surface.result.textures[1], uniforms.u_swellSlopes);
    bindTexture(3, surface.result.textures[3], uniforms.u_chopSlopes);
    bindTexture(4, ripple.result.textures[0], uniforms.u_rippleSlopes);
    if (ship) {
      gl.uniform4fv(uniforms.u_shipRect, ship.mirrorRect);
      bindTexture(5, ship.texture, uniforms.u_ship);
    }
    gl.bindVertexArray(grid.vertexArray);
    gl.drawElements(gl.TRIANGLES, grid.count, gl.UNSIGNED_INT, 0);
    // Unbind it before the ship is drawn into the same texture.
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, null);

    if (multisampled) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, waterFramebuffer);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target.framebuffer);
      gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height,
        gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    }
    if (ship) ship.draw(target, setSurfaceUniforms);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);

    uniforms = composite.uniforms;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(composite.program);
    gl.uniform2f(uniforms.u_resolution, canvas.width, canvas.height);
    gl.uniform1f(uniforms.u_night, night);
    gl.uniform1f(uniforms.u_grainSeed, grainSeed);
    gl.uniform1f(uniforms.u_time, rippleTime);
    bindTexture(0, target.texture, uniforms.u_water);
    gl.uniform4fv(uniforms.u_shipPose, pose);
    if (ship) {
      gl.uniform4fv(uniforms.u_shipRect, ship.rect);
      bindTexture(1, ship.texture, uniforms.u_ship);
    }
    gl.bindVertexArray(emptyVertexArray);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { buildGrid, simulate, draw };
}

// Devices without WebGL 2 or float render targets, and browsers that blocked
// WebGL (as Chrome does after GPU trouble), get no ocean, but the page still has
// to fade in.
let ocean = null;
if (gl) {
  try {
    ocean = createOcean();
    ocean.buildGrid(QUALITY_SETTINGS[currentQuality].grid);
  } catch (error) {
    ocean = null;
    console.warn('Unable to render the ocean.', error);
  }
}
if (!ocean) {
  revealPage();
  return;
}

function setQuality(quality) {
  if (!QUALITY_LEVELS.includes(quality) || quality === currentQuality) return;
  currentQuality = quality;
  ocean.buildGrid(QUALITY_SETTINGS[quality].grid);
  lastQualityChangeTime = performance.now();
}

function updateAutoQuality(time, fps) {
  // Add FPS sample with timestamp
  autoQualityFpsHistory.push({ time, fps });

  // Remove old samples outside the window
  const cutoff = time - AUTO_QUALITY_SAMPLE_TIME;
  while (autoQualityFpsHistory.length > 0 && autoQualityFpsHistory[0].time < cutoff) {
    autoQualityFpsHistory.shift();
  }

  // Need enough samples before making decisions
  if (autoQualityFpsHistory.length < 3) return;

  // Check cooldown
  if (time - lastQualityChangeTime < AUTO_QUALITY_COOLDOWN) return;

  // Calculate average FPS
  const avgFps = autoQualityFpsHistory.reduce((sum, s) => sum + s.fps, 0) / autoQualityFpsHistory.length;
  const currentIndex = QUALITY_LEVELS.indexOf(currentQuality);

  if (avgFps < AUTO_QUALITY_FPS_LOW && currentIndex > 0) {
    // FPS too low, reduce quality
    setQuality(QUALITY_LEVELS[currentIndex - 1]);
    autoQualityFpsHistory = []; // Reset history after change
  } else if (avgFps > AUTO_QUALITY_FPS_HIGH && currentIndex < QUALITY_LEVELS.length - 1) {
    // FPS high enough, try increasing quality
    setQuality(QUALITY_LEVELS[currentIndex + 1]);
    autoQualityFpsHistory = []; // Reset history after change
  }
}

// Changing the size of a canvas clears it to black. The render loop skips frames,
// so the size is only changed there, right before drawing, or resizing the window
// would flicker.
let canvasSizeOutdated = true;

function resize() {
  canvasSizeOutdated = true;
  syncHeroAnchorPosition(true);
}

function updateCanvasSize() {
  // Use the canvas's CSS layout size (set by 100vw × 100dvh in CSS),
  // which remains stable during pinch/browser zoom.
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  const pixelWidth = Math.round(width * pixelRatio);
  const pixelHeight = Math.round(height * pixelRatio);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  canvasSizeOutdated = false;
}

window.addEventListener('resize', resize);
resize();

// FPS tracking
let frameCount = 0;
let lastFpsUpdate = 0;

// Separate accumulated clocks let the motion preference change at runtime
// without jumping to a different point in either animation. Playback speed
// eases between modes so leaving a content page does not abruptly accelerate
// the ocean.
let waveTime = 0;
let grainTime = 0;
let lastAmbientMotionTime = null;
let ambientMotionIsReduced = null;
let ambientSpeedTransitionElapsed = AMBIENT_MOTION_SPEED_TRANSITION_DURATION;
let waveSpeed = 1.0;
let grainSpeed = 1.0;
let waveSpeedFrom = waveSpeed;
let grainSpeedFrom = grainSpeed;
let waveSpeedTo = waveSpeed;
let grainSpeedTo = grainSpeed;
let contentFrameRateCapActive = false;
let nextContentRenderTime = null;
let lastRenderTime = null;

function updateAmbientMotionClocks(time, contentPage) {
  const reduced = shouldReduceAmbientMotion(contentPage);

  if (lastAmbientMotionTime === null) {
    waveTime = time * 0.001;
    grainTime = time * 0.001;
    waveSpeed = reduced ? REDUCED_MOTION_WAVE_SPEED : 1.0;
    grainSpeed = reduced ? REDUCED_MOTION_GRAIN_SPEED : 1.0;
    waveSpeedFrom = waveSpeedTo = waveSpeed;
    grainSpeedFrom = grainSpeedTo = grainSpeed;
    ambientMotionIsReduced = reduced;
    lastAmbientMotionTime = time;
    return;
  }

  // After a hiccup carry on from where the waves were instead of skipping.
  const delta = Math.min(0.1, Math.max(0, (time - lastAmbientMotionTime) * 0.001));
  if (reduced !== ambientMotionIsReduced) {
    ambientMotionIsReduced = reduced;
    ambientSpeedTransitionElapsed = 0;
    waveSpeedFrom = waveSpeed;
    grainSpeedFrom = grainSpeed;
    waveSpeedTo = reduced ? REDUCED_MOTION_WAVE_SPEED : 1.0;
    grainSpeedTo = reduced ? REDUCED_MOTION_GRAIN_SPEED : 1.0;
  }

  if (ambientSpeedTransitionElapsed < AMBIENT_MOTION_SPEED_TRANSITION_DURATION) {
    ambientSpeedTransitionElapsed = Math.min(
      ambientSpeedTransitionElapsed + delta,
      AMBIENT_MOTION_SPEED_TRANSITION_DURATION
    );
    const progress = ambientSpeedTransitionElapsed / AMBIENT_MOTION_SPEED_TRANSITION_DURATION;
    const eased = easeInOut(progress);
    waveSpeed = waveSpeedFrom + (waveSpeedTo - waveSpeedFrom) * eased;
    grainSpeed = grainSpeedFrom + (grainSpeedTo - grainSpeedFrom) * eased;
  } else {
    waveSpeed = waveSpeedTo;
    grainSpeed = grainSpeedTo;
  }

  waveTime += delta * waveSpeed;
  grainTime += delta * grainSpeed;
  lastAmbientMotionTime = time;
}

// Keep the transition smooth at the regular frame rate and full resolution, then reduce GPU work once a content page has settled into its
// slower ambient motion.
function shouldRenderAmbientFrame(time, contentPage) {
  const shouldReduceContentResources = contentPage &&
    ambientMotionIsReduced &&
    ambientSpeedTransitionElapsed >= AMBIENT_MOTION_SPEED_TRANSITION_DURATION;

  contentPageResolutionReduced = shouldReduceContentResources;

  if (!shouldReduceContentResources) {
    contentFrameRateCapActive = false;
    nextContentRenderTime = null;
    return lastRenderTime === null || time - lastRenderTime >= MIN_FRAME_INTERVAL;
  }

  if (!contentFrameRateCapActive || nextContentRenderTime === null) {
    contentFrameRateCapActive = true;
    nextContentRenderTime = time + CONTENT_PAGE_RENDER_INTERVAL;
    return true;
  }

  // Allow a small tolerance for requestAnimationFrame timestamp rounding.
  if (time + 0.5 < nextContentRenderTime) return false;

  const elapsedIntervals = Math.floor(
    (time + 0.5 - nextContentRenderTime) / CONTENT_PAGE_RENDER_INTERVAL
  ) + 1;
  nextContentRenderTime += elapsedIntervals * CONTENT_PAGE_RENDER_INTERVAL;
  return true;
}

// Ripple system
const RIPPLE_LIFETIME = 12;
const ripples = []; // Array of {x, z, time, amplitude}
const rippleUniformData = new Float32Array(MAX_RIPPLES * 4);

function screenToWaterHit(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const view = getOceanView(rect.width / rect.height);
  const x = ((clientX - rect.left) / rect.width * 2 - 1) * rect.width / rect.height;
  const y = 1 - (clientY - rect.top) / rect.height * 2;
  // Same camera tilt as rayFor() in GLSL. Clicks on the sky miss the water.
  const c = Math.cos(OCEAN_CAMERA_TILT);
  const n = Math.sin(OCEAN_CAMERA_TILT);
  const rayY = c * y + n * OCEAN_CAMERA_DEPTH;
  const rayZ = c * OCEAN_CAMERA_DEPTH - n * y;
  if (rayY > -0.01) return null;
  const t = -view.height / rayY;
  return { x: x * t, z: rayZ * t };
}

function addRipple(worldX, worldZ, time, amplitude) {
  ripples.push({ x: worldX, z: worldZ, time: time, amplitude: amplitude });
  if (ripples.length > MAX_RIPPLES) {
    ripples.shift();
  }
}

function getRippleUniforms(time) {
  // Expired ripples used to remain in the shader's dynamic loop forever.
  // Birth times are ordered, so pruning is cheap and keeps the common idle
  // path at zero iterations. Reuse the upload buffer to avoid per-frame GC.
  while (ripples.length && time - ripples[0].time > RIPPLE_LIFETIME) {
    ripples.shift();
  }

  for (let i = 0; i < ripples.length; i++) {
    const r = ripples[i];
    rippleUniformData[i * 4 + 0] = r.x;
    rippleUniformData[i * 4 + 1] = r.z;
    rippleUniformData[i * 4 + 2] = r.time;
    rippleUniformData[i * 4 + 3] = r.amplitude;
  }
  return rippleUniformData;
}

// The light theme sets dark text directly on the water. Shadows behind the
// text of the current page are lifted so it stays readable over dark waves.
let textAreaElement = null;
let textAreaStrength = 0;
const textArea = [0.5, 0.5, 1, 1]; // center and radius, relative to the canvas

function updateTextArea(delta) {
  const element = document.querySelector('.home-hero-text, .error-text');
  if (element !== textAreaElement) {
    // Fade out behind the previous text before moving on to the next one.
    textAreaStrength = Math.max(0, textAreaStrength - delta / 0.4);
    if (textAreaStrength > 0) return;
    textAreaElement = element;
  }
  if (!element) return;
  textAreaStrength = Math.min(1, textAreaStrength + delta / 0.4);
  const rect = element.getBoundingClientRect();
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  textArea[0] = (rect.left + rect.width / 2) / width;
  textArea[1] = 1 - (rect.top + rect.height / 2) / height;
  textArea[2] = rect.width / 2 / width * 1.2 + 0.03;
  textArea[3] = rect.height / 2 / height + 0.15;
}

// Eight taps anywhere on the page, including the frame over the canvas.
// Don't load the model or allocate its render target until the first voyage.
const NO_SHIP = new Float32Array(4);
const NO_COURSE = new Float32Array(3);
let launchShip = null;
let voyage = null;
let antialiasWater = false;
let tapCount = 0;
let lastTap = 0;
document.addEventListener('click', async (event) => {
  if (voyage || tapCount === 8) return;
  if (event.target.closest('a, button, input, select, textarea, [contenteditable]')) return;
  tapCount = event.timeStamp - lastTap > 1200 ? 1 : tapCount + 1;
  lastTap = event.timeStamp;
  if (tapCount !== 8) return;
  try {
    if (!launchShip) {
      const { createShip } = await import('/static/ship.js');
      launchShip = await createShip(gl, createProgramInBackground, catchUp, GLSL_CAMERA, projectWater);
      // The first use of a program in a new way takes the GPU a moment, so
      // let the water switch over before the ship arrives.
      antialiasWater = true;
      await catchUp();
    }
    voyage = launchShip(waveTime);
  } catch (error) {
    console.warn('Unable to launch the ship.', error);
  }
  antialiasWater = false;
  tapCount = 0;
});

// Ripple on click
canvas.addEventListener('click', (e) => {
  const hit = screenToWaterHit(e.clientX, e.clientY);
  if (!hit) return;
  addRipple(hit.x, hit.z, waveTime, 1.2);
});

// Mark shader as ready after first successful frame
let shaderReady = false;
function markShaderReady() {
  if (!shaderReady) {
    shaderReady = true;
    canvas.classList.add('shader-ready');
  }
}

function render(time) {
  const contentPage = isContentPage();
  updateAmbientMotionClocks(time, contentPage);

  if (!shouldRenderAmbientFrame(time, contentPage) && !canvasSizeOutdated) {
    requestAnimationFrame(render);
    return;
  }

  // Measure FPS for adaptive quality. Ignore the intentional content-page cap
  // so it is not mistaken for a performance problem.
  if (contentFrameRateCapActive) {
    frameCount = 0;
    lastFpsUpdate = time;
  } else {
    frameCount++;
    if (time - lastFpsUpdate >= 1000) {
      const fps = frameCount;

      // Update auto quality based on measured FPS
      updateAutoQuality(time, fps);

      frameCount = 0;
      lastFpsUpdate = time;
    }
  }

  if (canvasSizeOutdated) updateCanvasSize();
  updateTextArea(lastRenderTime === null ? 1 : (time - lastRenderTime) * 0.001);
  lastRenderTime = time;

  const isLowDpi = window.devicePixelRatio < LOW_DPI_THRESHOLD;
  ocean.simulate(OCEAN_TIME_OFFSET + waveTime * OCEAN_TIME_SCALE);
  ocean.draw({
    scale: QUALITY_SETTINGS[currentQuality].waterScale *
      (isLowDpi ? LOW_DPI_WATER_SCALE : 1.0) *
      (contentPageResolutionReduced ? CONTENT_PAGE_WATER_SCALE : 1.0),
    night: updateNightBlend(time),
    // New grain about eight times a second.
    grainSeed: Math.floor(grainTime * 8.4) % 512 * 17,
    rippleTime: waveTime,
    antialias: antialiasWater
  });
  markShaderReady();
  requestAnimationFrame(render);
}

requestAnimationFrame(render);

revealPage();

})();
