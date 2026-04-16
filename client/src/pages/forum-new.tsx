import { CreatePostForm } from "@/components/forum/create-post-form";

export default function ForumNew() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <CreatePostForm />
      </div>
    </div>
  );
}