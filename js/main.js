// Richarts – shared site script (mobile menu, lightbox, reveal-in, gallery filter, contact form)
(function(){
  'use strict';

  // Zusätzliche Absicherung: falls der Browser die Scroll-Position trotzdem
  // wiederherstellt (oder zum Hero-Anker "#top" statt ganz nach oben springt),
  // nach dem vollständigen Laden erneut exakt ganz nach oben springen.
  function isTopHash(){ return !location.hash || location.hash === '#top'; }
  window.addEventListener('load', function(){
    if(isTopHash()){
      window.scrollTo(0,0);
      if(location.hash === '#top' && history.replaceState){
        history.replaceState(null, '', location.pathname + location.search);
      }
    }
  });

  // Logo-Klick soll immer exakt ganz nach oben scrollen statt zum Hero-Anker
  // zu springen (der sitzt direkt unter dem sticky Header; ein nativer
  // Anker-Sprung würde die Seite um die Header-Höhe versetzt lassen).
  document.querySelectorAll('a[href$="#top"]').forEach(function(a){
    a.addEventListener('click', function(e){
      var url;
      try{ url = new URL(a.getAttribute('href'), location.href); }catch(err){ return; }
      if(url.pathname === location.pathname){
        e.preventDefault();
        window.scrollTo({top:0, left:0, behavior:'smooth'});
        if(history.replaceState){ history.replaceState(null, '', url.pathname + url.search); }
      }
    });
  });

  // Kommt man über den "Sicherheitsraum anfragen"-Button von der
  // Panikräume-Seite (?kategorie=panikraum), die passende Kategorie im
  // Kontaktformular schon vorauswählen.
  (function(){
    var params = new URLSearchParams(location.search);
    if(params.get('kategorie') !== 'panikraum') return;
    var opt = document.querySelector('#kategorie option[data-panikraum-option]');
    var sel = document.getElementById('kategorie');
    if(opt && sel){ sel.value = opt.value; }
  })();

  // Mobiles Menü
  var menuBtn = document.getElementById('menuBtn');
  var mobilePanel = document.getElementById('mobilePanel');
  if(menuBtn && mobilePanel){
    menuBtn.addEventListener('click', function(){
      var isOpen = mobilePanel.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      menuBtn.textContent = isOpen ? '✕' : '☰';
    });
    mobilePanel.querySelectorAll('a').forEach(function(a){
      a.addEventListener('click', function(){
        mobilePanel.classList.remove('open');
        menuBtn.setAttribute('aria-expanded','false');
        menuBtn.textContent = '☰';
      });
    });
  }

  // Sprachwahl als Dropdown: nur aktuelle Sprache zeigen, Klick öffnet die Liste
  var langNames = {DE:'Deutsch', FR:'Français', EN:'English', LU:'Lëtzebuergesch'};
  var chevron = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  var langSwitches = document.querySelectorAll('.lang-switch');
  function closeLangs(except){
    langSwitches.forEach(function(sw){
      if(sw === except) return;
      sw.classList.remove('open');
      var b = sw.querySelector('.lang-current'); if(b) b.setAttribute('aria-expanded','false');
    });
  }
  langSwitches.forEach(function(sw){
    var active = sw.querySelector('.lang-link.active');
    if(!active) return;
    var code = active.textContent.trim();
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lang-current';
    btn.setAttribute('aria-expanded','false');
    btn.setAttribute('aria-label', (langNames[code] || code) + ', Sprache wechseln');
    btn.innerHTML = '<span class="lc-code">' + code + '</span><span class="lc-name">' + (langNames[code] || code) + '</span>' + chevron;
    var menu = document.createElement('div');
    menu.className = 'lang-menu';
    sw.querySelectorAll('.lang-link').forEach(function(a){
      var c = a.textContent.trim();
      a.innerHTML = '<span class="code">' + c + '</span>' + (langNames[c] || c);
      if(a.classList.contains('active')) a.setAttribute('aria-current','true');
      menu.appendChild(a);
    });
    sw.appendChild(btn);
    sw.appendChild(menu);
    sw.classList.add('is-dropdown');
    btn.addEventListener('click', function(e){
      e.stopPropagation();
      closeLangs(sw);
      var isOpen = sw.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  });
  document.addEventListener('click', function(){ closeLangs(); });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') closeLangs(); });

  // Geschichte: goldene Linie füllt sich beim Scrollen
  var timeline = document.querySelector('.timeline');
  if(timeline){
    var tlTicking = false;
    var updateTimeline = function(){
      var r = timeline.getBoundingClientRect();
      var p = (window.innerHeight * 0.6 - r.top) / r.height;
      timeline.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4));
      tlTicking = false;
    };
    window.addEventListener('scroll', function(){
      if(!tlTicking){ tlTicking = true; requestAnimationFrame(updateTimeline); }
    }, {passive:true});
    window.addEventListener('resize', updateTimeline);
    updateTimeline();
  }

  // Lightbox (Projektfotos vergrössern)
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxClose = document.getElementById('lightboxClose');

  function openLightbox(src, alt){
    if(!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || '';
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox(){
    if(!lightbox) return;
    lightbox.hidden = true;
    lightboxImg.src = '';
    document.body.style.overflow = '';
  }
  if(lightbox){
    lightbox.addEventListener('click', closeLightbox);
    if(lightboxClose){
      lightboxClose.addEventListener('click', function(e){ e.stopPropagation(); closeLightbox(); });
    }
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && !lightbox.hidden){ closeLightbox(); }
    });
  }
  document.querySelectorAll('.project-images img, .history-photo img').forEach(function(img){
    img.addEventListener('click', function(){ openLightbox(img.src, img.alt); });
  });

  // Sanftes Einblenden beim Scrollen
  if('IntersectionObserver' in window){
    var revealEls = document.querySelectorAll('.reveal');
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    }, {threshold:.1, rootMargin:'0px 0px -40px 0px'});
    revealEls.forEach(function(el){ el.classList.add('pre'); io.observe(el); });
  }

  // Galerie-Filter: die Projektkarten sind echte Links (fürs Crawlen/ohne JS
  // sichtbar) – JS blendet hier nur nach Kategorie/Tag ein oder aus.
  var filterToggle = document.getElementById('filterToggle');
  var filterPanel = document.getElementById('filterPanel');
  if(filterToggle && filterPanel){
    filterToggle.addEventListener('click', function(){
      var open = filterPanel.hidden;
      filterPanel.hidden = !open;
      filterToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  var cards = Array.prototype.slice.call(document.querySelectorAll('.project-card'));
  var catGroups = Array.prototype.slice.call(document.querySelectorAll('.cat-group'));
  if(cards.length){
    var state = { category: null, tag: null };

    function applyFilters(){
      var visibleCats = {};
      cards.forEach(function(card){
        var cat = card.getAttribute('data-category');
        var tags = (card.getAttribute('data-tags') || '').split('|');
        var show = (!state.category || state.category === cat) && (!state.tag || tags.indexOf(state.tag) !== -1);
        card.hidden = !show;
        if(show){ visibleCats[cat] = true; }
      });
      catGroups.forEach(function(group){
        group.hidden = !visibleCats[group.getAttribute('data-category')];
      });
      var emptyMsg = document.getElementById('galleryEmpty');
      if(emptyMsg){ emptyMsg.hidden = Object.keys(visibleCats).length > 0; }

      document.querySelectorAll('#categoryFilters .filter-pill').forEach(function(btn){
        btn.classList.toggle('active', btn.getAttribute('data-value') === (state.category || ''));
      });
      document.querySelectorAll('#tagFilters .filter-pill').forEach(function(btn){
        btn.classList.toggle('active', btn.getAttribute('data-value') === (state.tag || ''));
      });
      var resetBtn = document.getElementById('filtersReset');
      if(resetBtn){ resetBtn.hidden = !(state.category || state.tag); }
    }

    document.querySelectorAll('#categoryFilters .filter-pill').forEach(function(btn){
      btn.addEventListener('click', function(){
        state.category = btn.getAttribute('data-value') || null;
        applyFilters();
      });
    });
    document.querySelectorAll('#tagFilters .filter-pill').forEach(function(btn){
      btn.addEventListener('click', function(){
        var val = btn.getAttribute('data-value');
        state.tag = (state.tag === val) ? null : val;
        applyFilters();
      });
    });
    var resetBtn = document.getElementById('filtersReset');
    if(resetBtn){
      resetBtn.addEventListener('click', function(){
        state.category = null; state.tag = null; applyFilters();
      });
    }
  }

  // Zurück von einem Projekt in die Galerie: an der Stelle der Projektkarte
  // landen statt ganz oben. Wir merken uns dafür, von welcher Projekt-URL man
  // kommt (per Referrer/sessionStorage, da es jetzt echte Einzelseiten sind).
  (function(){
    var isGalleryPage = !!document.getElementById('galleryProjects');
    var isProjectPage = document.body.contains(document.querySelector('.project-photos-section'));

    if(isProjectPage){
      var currentFile = location.pathname.split('/').pop();
      try{ sessionStorage.setItem('richarts:lastProject', currentFile); }catch(e){}
    }
    if(isGalleryPage){
      var backLink = document.querySelector('.gallery-page-head .back-link');
      var cameFromProject = document.referrer && /\/projekt\//.test(document.referrer);
      var lastProject = null;
      try{ lastProject = sessionStorage.getItem('richarts:lastProject'); }catch(e){}
      if(cameFromProject && lastProject){
        var target = document.querySelector('.project-card[href$="' + lastProject + '"]');
        if(target){
          requestAnimationFrame(function(){
            requestAnimationFrame(function(){ target.scrollIntoView({block:'center'}); });
          });
        }
      }
    }
  })();

  // Kontaktformular -> mailto (kein Server, keine Datenübertragung)
  // Labels je nach Sprache der Seite (data-lang auf dem Formular).
  var MAIL_LABELS = {
    de: { subject: 'Anfrage über die Website – ', name: 'Name', email: 'E-Mail', phone: 'Telefon', kategorie: 'Kategorie', material: 'Material', nachricht: 'Nachricht' },
    fr: { subject: 'Demande via le site web – ', name: 'Nom', email: 'E-mail', phone: 'Téléphone', kategorie: 'Catégorie', material: 'Matériau', nachricht: 'Message' },
    en: { subject: 'Inquiry via website – ', name: 'Name', email: 'Email', phone: 'Phone', kategorie: 'Category', material: 'Material', nachricht: 'Message' }
  };
  var form = document.getElementById('anfrageForm');
  if(form){
    form.addEventListener('submit', function(ev){
      ev.preventDefault();
      var lang = form.getAttribute('data-lang') || document.documentElement.getAttribute('lang') || 'de';
      var L = MAIL_LABELS[lang] || MAIL_LABELS.de;
      var email = document.getElementById('email').value;
      var phone = document.getElementById('phone').value;
      var kategorie = document.getElementById('kategorie').value;
      var materialEl = document.getElementById('material');
      var material = materialEl ? materialEl.value : '';
      var nachricht = document.getElementById('nachricht').value;
      var subject = encodeURIComponent(L.subject + kategorie);
      var bodyLines = [
        L.name + ': ' + document.getElementById('name').value,
        L.email + ': ' + email,
        L.phone + ': ' + phone,
        L.kategorie + ': ' + kategorie
      ];
      if(material){ bodyLines.push(L.material + ': ' + material); }
      bodyLines.push('');
      bodyLines.push(L.nachricht + ':\n' + nachricht);
      var body = encodeURIComponent(bodyLines.join('\n'));
      window.location.href = 'mailto:info@richarts.lu?subject=' + subject + '&body=' + body;
    });
  }

  // Startseite: Leiste oben erst nach dem ersten Scrollen einblenden (auf dem Handy liegt sie sonst transparent über dem Foto)
  var hdr = document.querySelector('header');
  if(hdr && document.querySelector('.hero')){
    var setScrolled = function(){ hdr.classList.toggle('scrolled', window.scrollY > 24); };
    window.addEventListener('scroll', setScrolled, {passive:true});
    setScrolled();
    // Kopfzeilen-Elemente, die über dem Foto liegen, markieren (werden dort weiss)
    var heroPhoto = document.querySelector('.hero-media');
    var markOnPhoto = function(){
      if(!heroPhoto) return;
      var photoLeft = heroPhoto.getBoundingClientRect().left;
      hdr.querySelectorAll('.nav-cta > *').forEach(function(el){  // Menüpunkte links stehen immer auf hellem Grund
        var r = el.getBoundingClientRect();
        el.classList.toggle('on-photo', r.width > 0 && r.left + r.width / 2 > photoLeft);
      });
    };
    markOnPhoto();
    // Weisse Schrift erst zeigen, wenn das Foto fertig eingeblendet ist
    var heroReady = function(){ document.body.classList.add('hero-ready'); };
    if(heroPhoto && getComputedStyle(heroPhoto).animationName !== 'none'){
      heroPhoto.addEventListener('animationend', heroReady, {once:true});
      setTimeout(heroReady, 1600);
    } else { heroReady(); }
    window.addEventListener('resize', markOnPhoto);
    window.addEventListener('load', markOnPhoto);
    if(document.fonts && document.fonts.ready){ document.fonts.ready.then(markOnPhoto); }
  }

  // Startseite: Header-Logo ausblenden, solange das grosse Logo im Hero sichtbar ist
  var heroLogo = document.querySelector('.hero-logo');
  var siteHeader = document.querySelector('header');
  if(heroLogo && siteHeader && 'IntersectionObserver' in window){
    new IntersectionObserver(function(e){
      siteHeader.classList.toggle('logo-hidden', e[0].isIntersecting);
      // Menüpunkte verschieben sich dabei: Lage über dem Foto nach der Bewegung neu bestimmen
      if(typeof markOnPhoto === 'function'){ setTimeout(markOnPhoto, 450); }
    }).observe(heroLogo);
  }
})();
