import { LocalNotifications } from '@capacitor/local-notifications';
window.PantazisNotifications={
 async requestPermission(){const r=await LocalNotifications.requestPermissions();if(r.display!=='granted')throw new Error('Δεν δόθηκε άδεια');return r;},
 async schedule({id,title,body,at}){await LocalNotifications.schedule({notifications:[{id,title,body,schedule:{at:new Date(at)}}]});}
};
