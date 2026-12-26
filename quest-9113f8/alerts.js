self.addEventListener('push',event=>{
  event.waitUntil(self.registration.showNotification('After Hours',{body:'Time to leave. Tap to open your schedule.',tag:'after-hours-leave',icon:'./pager.jpg'}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const page=windows.find(w=>w.url.startsWith(self.registration.scope));
    return page?page.focus():self.clients.openWindow(self.registration.scope);
  })());
});
