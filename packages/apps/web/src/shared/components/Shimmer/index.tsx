import { ReactNode } from 'react';

const Shimmer = ({ children }: { children: ReactNode }) => <span role='status' className='text-shimmer text-[13px]'>{children}</span>;

export default Shimmer;
