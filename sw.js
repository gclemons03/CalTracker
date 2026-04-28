const CACHE = 'tracker-v1';

self.addEventListener('install', function(e) { self.skipWaiting(); });
self.addEventListener('activate', function(e) {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function(e) {
  e.respondWith(fetch(e.request).catch(function(){ return caches.match(e.request); }));
});

var swTimers = [];
var swSchedule = [];

function clearSwTimers() {
  swTimers.forEach(function(t) { try { clearTimeout(t); clearInterval(t); } catch(e){} });
  swTimers = [];
}

function showRem(rem) {
  var isAlarm = rem.isAlarm || false;
  var vibPat  = rem.vibrate ? [200, 100, 200] : [];
  if(isAlarm) vibPat = [300, 100, 300, 100, 300];
  var actions = isAlarm && rem.snooze
    ? [{action:'snooze5',title:'Snooze 5m'},{action:'snooze10',title:'Snooze 10m'},{action:'dismiss',title:'Dismiss'}]
    : [{action:'dismiss',title:'Dismiss'}];
  return self.registration.showNotification(rem.title, {
    body: rem.body,
    tag: rem.tag,
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    requireInteraction: isAlarm,
    vibrate: vibPat,
    silent: false,
    actions: actions,
    data: {url: self.registration.scope, rem: rem}
  });
}

function scheduleInSW(schedule) {
  clearSwTimers();
  swSchedule = schedule;
  var now = Date.now();
  schedule.forEach(function(rem) {
    var delay = rem.fireAt - now;
    if(delay < 0) return;
    var t = setTimeout(function() { showRem(rem); }, delay);
    swTimers.push(t);
  });
}

self.addEventListener('message', function(e) {
  if(!e.data || e.data.type !== 'SCHEDULE_REMINDERS') return;
  scheduleInSW(e.data.schedule || []);
});

self.addEventListener('notificationclick', function(e) {
  var action = e.action;
  var rem = e.notification.data && e.notification.data.rem;
  e.notification.close();
  if(action === 'snooze5' || action === 'snooze10') {
    var mins = action === 'snooze5' ? 5 : 10;
    if(rem) {
      var snoozed = Object.assign({}, rem, {tag:rem.tag+'-snooze', snooze:false});
      setTimeout(function() { showRem(snoozed); }, mins * 60 * 1000);
    }
    return;
  }
  e.waitUntil(
    clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list) {
      for(var i=0; i<list.length; i++) {
        if(list[i].url && list[i].focus) return list[i].focus();
      }
      if(clients.openWindow) return clients.openWindow(e.notification.data && e.notification.data.url || '/');
    })
  );
});
