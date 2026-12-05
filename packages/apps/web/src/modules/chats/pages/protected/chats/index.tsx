import Bar from '@/shared/components/Bar';
import ChatOmnibar from '@/modules/chats/components/ChatOmnibar';
import NewChat from '@/modules/chats/components/NewChat';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useChats } from '@/modules/chats/hooks/use-chats';

const ChatsPage = () => {
    const chats = useChats();

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar center={<ChatOmnibar />} />
            <div className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
                <div className='mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-10 px-4 py-10 sm:px-6 lg:pb-[12vh]'>
                    <NewChat />
                    {chats.length === 0 ? null : (
                        <section aria-label='Recent chats' className='flex flex-col lg:hidden'>
                            <h2 className='flex h-8 items-center text-[13px] font-medium text-muted'>Recent</h2>
                            <ul>
                                {chats.map((chat) => (
                                    <li key={chat.id} className='border-b border-line last:border-b-0'>
                                        <Link to={`/chats/${chat.id}`} className='flex h-12 items-center gap-3 text-[14px] text-foreground'>
                                            <span className='min-w-0 flex-1 truncate'>{chat.title}</span>
                                            <ChevronRight className='size-4 shrink-0 text-faint' aria-hidden='true' />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ChatsPage;
