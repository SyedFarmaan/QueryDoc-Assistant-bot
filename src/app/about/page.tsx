import Header from "@/src/components/Header";
import Footer from "../../components/Footer";

export default function AboutPage() {
  return (
    <>
    <Header/>
    <main className="h-dvh flex flex-col ">
      <section className="container mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-semibold mb-4">About Us</h1>
        <p className="text-gray-700 dark:text-gray-300 mb-6">
          Talk to Balakrishnan is a project created by RMRL with collaborators from Build2Learn. Our mission is to
          make AI-assisted interactions accessible, safe, and helpful for everyone.
        </p>
        <div className="space-y-4 text-gray-700 dark:text-gray-300">
          <p>
            This application showcases a conversational interface powered by modern web technologies and a thoughtful
            user experience. We continuously refine the product to improve reliability, accessibility, and delight.
          </p>
          <p>
            If you have feedback or would like to contribute, feel free to reach out to us. We welcome ideas and
            collaboration from the community.
          </p>
        </div>
      </section>      
    </main>
    <Footer />
    </>
  );
}
