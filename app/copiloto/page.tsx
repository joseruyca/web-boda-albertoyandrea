import type {Metadata} from 'next';
import Copilot from './copilot';

export const metadata:Metadata={
  title:'El carrete secreto · Andrea & Alberto',
  description:'Una misión del copiloto para la boda de Andrea y Alberto.',
  robots:{index:false,follow:false}
};

// An unlisted, opt-in preview. No wedding session, guest list or upload queue.
export default function CopilotPreview(){
  return <Copilot/>;
}
