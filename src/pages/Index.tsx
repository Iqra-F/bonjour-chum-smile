import { ChatWidget } from "@/components/ChatWidget";

const Index = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-purple-50 to-blue-50">
      <div className="text-center space-y-6 p-8">
        <h1 className="text-5xl font-bold text-gray-900">
          OmniDent AI Chat Widget
        </h1>
        <p className="text-xl text-gray-600">
          Your AI-powered dental assistant
        </p>
      </div>
      <ChatWidget />
    </div>
  );
};

export default Index;
