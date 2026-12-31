const films=[
 ['PeIURNCBWVY','Air 3S • Your first flight','Follow the controller and preflight walkthrough with the motors off.'],
 ['TjLmBR1BQ24','Ten practice drills','Watch the stick inputs. Try a slow stop and a square in DJI Simulator on your RC 2.'],
 ['FIXhm43Oolw','Recognizing airspace classes','Pause at a boundary and identify the floor before the explanation.'],
 ['s3qwUOo7rak','Reading airspace for the exam','Compare the charted altitude with the ground elevation.'],
 ['USycQBCTMZE','LAANC walkthrough','Identify where to set the flight area and time. App screens may change.'],
 ['wwrcr3brAtg','Decode METARs and TAFs','Read each group aloud before the instructor does.'],
 ['S98bpGRgM4E','Thunderstorms and fronts','Look for warning signs that mean you should stop flying early.'],
 ['3NhEBYwV2jQ','Loading and performance','Focus on balance, density altitude and power demand.'],
 ['CPEOzjBLK_Y','Airport operations','Trace a downwind leg, base turn and final approach.'],
 ['Zbn6vtdL8Ik','Night and crowd concepts','Historical explainer. Check today’s rules in Learn before relying on it.',4606],
 ['voenFGv3UZE','In-flight emergencies','Pause and decide what you would do before the explanation.'],
 ['hRPQlwg-xvc','60 exam practice questions','Answer the practice questions before the presenter does.'],
 ['WSkWaYRUF0M','Flight rules and crew review','Review your missed topics, then retry them without notes.'],
 ['EI19np8sGvs','Camera movement and storytelling','Choose a camera move, then describe a safe route to get it.']
];
const teachers=['Air Photography','Drone On!','Dave Grenier',"Mr. Mig’s Classroom",'UAV Coach',"Mr. Mig’s Classroom",'Pilot Training System','Pilot Training System','Jeremy Maurer','Pilot Institute Drones','TheDroneCoach','MikeSytes','MikeSytes','Jeven Dovey'];
function watch(day){
 const [id,title,note,time]=films[day];
 return '<a class="watch" href="https://www.youtube.com/watch?v='+id+(time?'&amp;t='+time+'s':'')+'" target="_blank" rel="noopener noreferrer"><small>▶ YOUTUBE ↗ · '+teachers[day]+'</small><b>'+title+'</b><span>'+note+'</span></a>';
}
