export default function HelpPage() {
    return (
        <div className="relative flex h-screen flex-col items-center overflow-y-auto px-6 pt-16">
            <div className="w-full max-w-3xl space-y-8">
                <h1 className="font-corben text-center text-3xl font-bold">Help & FAQ</h1>

                <section className="space-y-3">
                    <h2 className="text-xl font-semibold">What is Hueify?</h2>
                    <p className="text-gray-700 dark:text-gray-300">
                        Hueify sorts Spotify playlists by the dominant color of their tracks&apos;
                        album artwork.
                    </p>
                </section>

                {/* <section className="space-y-3">
          <h2 className="text-xl font-semibold">
            Why do I need to give Hueify access to my Spotify account?
          </h2>
          <p className="text-gray-700 dark:text-gray-300">
            Hueify uses the <span className="font-medium">Spotify Web API </span> and requires you
            to authorise the app with your Spotify account in order to save your newly sorted
            playlists.
          </p>
        </section> */}

                <section className="space-y-3">
                    <h2 className="text-xl font-semibold">How do I use it?</h2>
                    <ol className="ml-4 list-inside list-decimal space-y-2 text-gray-700 dark:text-gray-300">
                        <li>
                            Copy the link of the playlist you want to sort. (Three dots &gt; Share
                            &gt; Copy link to playlist)
                        </li>
                        <li>Paste it in searchbar on the homepage.</li>
                        <li>Review and fine-tune the sort results.</li>
                        <li>Save the playlist to Spotify and add it to your own library.</li>
                    </ol>
                </section>

                <section className="space-y-3">
                    <h2 className="text-xl font-semibold">Why can&apos;t I sign in?</h2>
                    <p className="text-gray-700 dark:text-gray-300">
                        Hueify is currently limited to 5 users due to Spotify&apos;s API policy.
                        Please contact me if you are interested :)
                    </p>
                </section>

                <section className="space-y-3">
                    <h2 className="text-xl font-semibold">Need more help or have any feedback?</h2>
                    <p className="text-gray-700 dark:text-gray-300">
                        You can reach me at{' '}
                        <a
                            href="mailto:luke@sukelully.dev"
                            className="text-blue-600 underline dark:text-blue-400"
                        >
                            luke@sukelully.dev
                        </a>
                        &nbsp;and I&apos;ll get back to you!
                    </p>
                </section>
            </div>
        </div>
    );
}
