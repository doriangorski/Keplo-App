import { ForumPostDetail } from "@/components/forum/forum-post-detail";

export default function ForumPost() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <ForumPostDetail />
      </div>
    </div>
  );
}