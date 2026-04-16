'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Star } from 'lucide-react';
import { toggleBookmarkAction } from '@/features/teams/actions/bookmark-actions';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

interface BookmarkButtonProps {
  targetId: string;
  targetType: 'company' | 'project';
  initialBookmarked: boolean;
}

export function BookmarkButton({ targetId, targetType, initialBookmarked }: BookmarkButtonProps) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleToggle = async () => {
    setLoading(true);
    try {
      const res = await toggleBookmarkAction(targetId, targetType);
      if (res.success) {
        setBookmarked(res.bookmarked!);
        toast.success(res.bookmarked ? 'Added to favorites' : 'Removed from favorites');
        router.refresh();
      } else {
        toast.error('Failed to update favorite');
      }
    } catch {
      toast.error('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={handleToggle}
      disabled={loading}
      className={`transition-colors ${bookmarked ? 'bg-amber-100 border-amber-200 hover:bg-amber-200 focus:bg-amber-200' : ''}`}
      title={bookmarked ? 'Remove from favorites' : 'Add to favorites'}
    >
      <Star 
        className={`w-4 h-4 transition-all ${bookmarked ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground'}`} 
      />
    </Button>
  );
}
