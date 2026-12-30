import type { ReactNode } from "react";

export interface GalleryPhoto {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface BioMilestone {
  id: string;
  /** Age at the time of this milestone. */
  age: number;
  /** Shown instead of a repeated age once age stops changing. */
  dateLabel?: string;
  /** One element per paragraph, so photo strips can go between them. */
  paragraphs: ReactNode[];
  /** Optional looping photo strip under the text. Every photo is shown at the same height, at its true shape. */
  gallery?: GalleryPhoto[];
  /** Photo strips placed between paragraphs. `after` is the paragraph number the strip follows (1 = after the first). */
  inlineGalleries?: { after: number; photos: GalleryPhoto[] }[];
}

export const bioMilestones: BioMilestone[] = [
  {
    id: "english",
    age: 5,
    paragraphs: [
      <p key="1">
        I come from Samarkand, an ancient caravan city in the middle of
        somewhere. I grew up on English cartoons. My dad started teaching me the
        basics when I was five, and I was fluent long before all these exams and
        the SAT thing showed up.
      </p>,
      <p key="2">
        I may take this whole thing for granted at times, but it was a huge
        privilege, and it paid somehow off somewhere in the middle: a full merit
        scholarship to a competitive private school in town, a few college
        acceptances which I didn&apos;t pursue, and Discord, Reddit, and Twitter
        without end. English put the whole discourse on technological,
        philosophical, and whatever-ical thought to a click away.
      </p>,
      <p key="3">
        But the biggest benefit it had was the ability to teach myself. English
        was my caravan, a door to exploring the world far beyond the reaches of
        mere Samarkand. And that, to me, is worth more than any bachelor&apos;s
        diploma.
      </p>,
    ],
  },
  {
    id: "high-school",
    age: 16,
    inlineGalleries: [
      {
        after: 2,
        photos: [
          {
            src: "/images/about/high-school-pose.webp",
            alt: "Me striking a pose in front of a school banner at night",
            width: 800,
            height: 1067,
          },
          {
            src: "/images/about/the-plague.webp",
            alt: "Me wearing a travel pillow and holding The Plague by Albert Camus",
            width: 800,
            height: 1067,
          },
          {
            src: "/images/about/graduation-friends.webp",
            alt: "Four of us in graduation gowns and suits in front of balloons and a Graduation 2024 sign",
            width: 360,
            height: 480,
          },
        ],
      },
      {
        after: 3,
        photos: [
          {
            src: "/images/about/high-school-speaking.webp",
            alt: "Me speaking to a room, holding a notebook, in front of a bright window",
            width: 640,
            height: 480,
          },
          {
            src: "/images/about/silk-road-paper.webp",
            alt: "The abstract of my paper, Fragments of Power: Foucault and Disruptions and Disjunctures in the Silk Road Narratives",
            width: 1198,
            height: 861,
          },
          {
            src: "/images/about/graduation-caps.webp",
            alt: "Black and white photo of graduates throwing their caps into the air on stage while the crowd films",
            width: 1029,
            height: 480,
          },
        ],
      },
    ],
    paragraphs: [
      <p key="1">
        At sixteen I changed schools to a new English-taught place, full of
        like-minded peers. It was there that, for the first time, I was asked,
        in complete seriousness, what I wanted to do with my life.
        Pick-a-major-then-pursue-it-in-college-and-then-get-a-job kind of
        seriousness. In most of the world a sixteen-year-old can&apos;t rent a
        car. They can&apos;t own a house legally. Nor have the right to vote.
        But I had to make that decision somehow, or someone else would decide
        for me.
      </p>,
      <p key="2">
        A few conversations at school, and I was swept into philosophy and
        politics. Why? Well, first of all, Philosophy is &ldquo;exotic&rdquo;.
        Tell an average Uzbek that you study the meaning of life and he will
        take you for an escapee from a psychiatric clinic or for someone who has
        watched too much <em>True Detective</em> (Matthew McConaughey the goat).
        So philosophy I studied. Explored the caves with Plato. Learnt that
        Hobbes thought life was &ldquo;nasty, brutish, and short,&rdquo; and
        then lived to ninety-one. And that most from Europe preached about
        glorious purpose to fulfill, but got wasted out in Bavarian bars or died
        in circumstances their biographers describe with great tact.
      </p>,
      <p key="3">
        At some point, Yale became my mission. It didn&apos;t work out. Neither
        the admission nor, as it turned out, the politics or philosophy
        (whichever it was that occupied my teen mind). To make some reform,
        I&apos;d have to hand my hopes to a committee of people who had
        collectively decided to hate every Monday morning, who drank their flat
        whites beside stacks of paper that collected dust for months untouched,
        and who would, in due course, produce a memo. I needed a field where my
        actions led to direct results, however good or bad the output was.
      </p>,
      <p key="4">
        That summer when I graduated from high school, I dropped social science.
      </p>,
    ],
  },
  {
    id: "agora",
    age: 18,
    dateLabel: "Jan 2025",
    inlineGalleries: [
      {
        after: 1,
        photos: [
          {
            src: "/images/about/agora/website.webp",
            alt: "The Agora website homepage",
            width: 878,
            height: 480,
          },
          {
            src: "/images/about/agora/office-wall.webp",
            alt: 'The Agora office wall reading "You will never walk alone"',
            width: 360,
            height: 480,
          },
          {
            src: "/images/about/agora/group.webp",
            alt: "A group photo of Agora students and mentors in a courtyard",
            width: 640,
            height: 480,
          },
          {
            src: "/images/about/agora/telegram.webp",
            alt: "The Agora Telegram channel with over 2,000 subscribers",
            width: 806,
            height: 480,
          },
        ],
      },
      {
        after: 2,
        photos: [
          {
            src: "/images/about/agora/i-write.webp",
            alt: 'Agora poster reading "I write; therefore I am."',
            width: 221,
            height: 480,
          },
          {
            src: "/images/about/agora/team-cafe.webp",
            alt: "Three of us at a cafe table with a laptop",
            width: 640,
            height: 480,
          },
          {
            src: "/images/about/agora/atlas.webp",
            alt: "The cover of Atlas, Getting the Words Right",
            width: 371,
            height: 480,
          },
          {
            src: "/images/about/agora/on-writing-well.webp",
            alt: "On Writing Well by William Zinsser next to a laptop showing a slide",
            width: 360,
            height: 480,
          },
          {
            src: "/images/about/agora/books.webp",
            alt: "A table of books for our writing mentors, including Gödel, Escher, Bach, Surely You're Joking, Mr. Feynman and On Writing",
            width: 480,
            height: 640,
          },
        ],
      },
    ],
    paragraphs: [
      <p key="1">
        A few summers later, and a few good times with me having tried my luck
        in fields far beyond my comprehension, I still wanted something that
        would change things right away. And I liked writing, so in January 2025 I
        started a small project called{" "}
        <a
          href="https://www.agorawriting.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Agora
        </a>
        , which connected students with creative writing mentors. I did
        everything. I made the sales calls, ran the customer interviews, looked
        after the social media page, taught a bit myself, and pushed a few
        commits to GitHub to get the website running. Nobody wrote a memo about
        any of it. Agora was making about 10k USD a month when, in early 2026, I
        sold it to a{" "}
        <a
          href="https://satashkent.uz/"
          target="_blank"
          rel="noopener noreferrer"
        >
          bigger educational company
        </a>{" "}
        in town. That was how I walked into business, more or less.
      </p>,
      <p key="2">
        There was a question that had long been lingering in my mind: what I
        want to do with this life, as a multi-celled organism. I remember
        spamming Naval&apos;s podcast in the hope that it would hand me my
        so-called glorious purpose, and I&apos;m not sure how much it helped.
        What I did know was that I wanted to make some impact on the world and,
        I&apos;ll admit, some money along the way. That seemed to line up with
        whatever moral compass I was born with. I don&apos;t know why. I doubt
        anyone does. Life is too short to deliberate over every action, so you
        just do it and hope it makes sense looking back. Or you just don&apos;t
        do it, which can sometimes be as good as not doing it. Maybe it is my
        middle-income background or me just being a 20 year old, but I went with
        the former.
      </p>,
    ],
  },
  {
    id: "ai500",
    age: 19,
    dateLabel: "Nov 2025",
    gallery: [
      {
        src: "/images/about/ai500/hacking.webp",
        alt: "Two of us working on laptops at the AI500 hackathon, at the table for team Apollo",
        width: 719,
        height: 480,
      },
      {
        src: "/images/about/ai500/pitch-deck.webp",
        alt: "The title slide of our Apollo AI pitch deck",
        width: 876,
        height: 480,
      },
      {
        src: "/images/about/ai500/pitch-portrait.webp",
        alt: "Me pitching Apollo on stage at AI500",
        width: 320,
        height: 480,
      },
      {
        src: "/images/about/ai500/pitch-stage.webp",
        alt: "Presenting the Apollo plant disease detection slide to the AI500 audience",
        width: 720,
        height: 480,
      },
      {
        src: "/images/about/ai500/winners.webp",
        alt: "Our team holding the first place prize cheque at AI500",
        width: 720,
        height: 480,
      },
      {
        src: "/images/about/ai500/confetti.webp",
        alt: "Gold confetti falling as we hold the first place cheque",
        width: 702,
        height: 480,
      },
      {
        src: "/images/about/ai500/ceremony.webp",
        alt: "The AI500 award stage with all the winning teams and their cheques",
        width: 720,
        height: 480,
      },
    ],
    paragraphs: [
      <p key="1">
        After Agora, AI was the obvious choice, which is just another way of
        saying I did what everyone else was doing. A few friends and I started
        frequenting arxiv.org, printing out AI papers and greening our GitHubs
        with repos of experiments we (at best) half understood. The habit soon
        turned into a weekly paper club. Somewhere in the middle, the{" "}
        <a
          href="https://hackathons.uz/en/event/?id=1048"
          target="_blank"
          rel="noopener noreferrer"
        >
          AI500 hackathon
        </a>{" "}
        popped up. The prize pool drew us in, and we kept advancing through the
        stages until, at some point, we actually had to make a project. We took
        a public dataset from Kaggle, hooked it up to convolutional neural
        networks, put a nice interface and a demo on top, and called it Apollo,
        an agritech project on machine vision. I pitched for the first time in
        my life, and somehow (maybe the idea fit the hackathon&apos;s theme, or
        maybe the Uzbek startup scene was short on proper talent) we won first
        place and the 20k USD that came with it. It sent me further into AI and
        startups, so I started learning engineering and machine vision properly.
      </p>,
    ],
  },
  {
    id: "nuu",
    age: 19,
    dateLabel: "Jan 2026",
    gallery: [
      {
        src: "/images/about/nuu/quadruped.webp",
        alt: "A quadruped robot at the lab",
        width: 641,
        height: 480,
      },
      {
        src: "/images/about/nuu/humanoid-unboxing.webp",
        alt: "Unboxing a humanoid robot",
        width: 360,
        height: 480,
      },
      {
        src: "/images/about/nuu/lidar-robot.webp",
        alt: "A wheeled robot with a lidar sensor",
        width: 1093,
        height: 480,
      },
      {
        src: "/images/about/nuu/rviz-slam.webp",
        alt: "A SLAM map in RViz on a laptop screen",
        width: 640,
        height: 480,
      },
      {
        src: "/images/about/nuu/jetson-nano.webp",
        alt: "A Jetson Nano board on the bench",
        width: 360,
        height: 480,
      },
      {
        src: "/images/about/wpt-paper.webp",
        alt: "First page of the paper Multi-Object Charging in Room-Sized Weakly Coupled WPT System, from the lab I worked with",
        width: 495,
        height: 640,
      },
    ],
    paragraphs: [
      <p key="1">
        In the spring of 2026 I joined a robotics lab at New Uzbekistan
        University to research wireless power transfer for moving robots, which
        is to say charging a robot without making it stop. I shared the lab with{" "}
        <a
          href="https://newuu.uz/en/employee/view/faculty-members/209"
          target="_blank"
          rel="noopener noreferrer"
        >
          Professor Belov
        </a>
        . It was a long way from sales calls. Somewhere in the middle I made a
        few updates to my LinkedIn, and in no time there was an offer from{" "}
        <a
          href="https://higgsfield.ai/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Higgsfield
        </a>{" "}
        in my inbox: growth manager.
      </p>,
    ],
  },
  {
    id: "higgsfield",
    age: 19,
    dateLabel: "June 2026",
    gallery: [
      {
        src: "/images/about/higgsfield/office-meeting.webp",
        alt: "A meeting in the Higgsfield office",
        width: 640,
        height: 480,
      },
      {
        src: "/images/about/higgsfield/iman-gadzhi-billboard.webp",
        alt: "The Iman Gadzhi billboard at the Higgsfield office",
        width: 360,
        height: 480,
      },
      {
        src: "/images/about/higgsfield/desk-setup.webp",
        alt: "My desk setup at Higgsfield",
        width: 360,
        height: 480,
      },
    ],
    paragraphs: [
      <p key="1">
        I joined, and for three months I worked very hard. I hosted Iman Gadzhi
        in the office. I talked about efficient computing with Yerzat Dulat, the
        CTO at Higgs. I became smoke buddies with one of the founding engineers
        (I don&apos;t smoke. I was just watching). I also burnt 100k USD in
        creator partnerships.
      </p>,
    ],
  },
  {
    id: "quit",
    age: 19,
    dateLabel: "Sept 2026",
    paragraphs: [
      <p key="1">
        Higgs was fun, but I quit. I was working 90 to 100 hours a week on a
        startup that wasn&apos;t my own, and although the company scaled fast,
        the scope of my work didn&apos;t seem to challenge me enough. That is a
        strange complaint about a job most people would be glad to have, and I
        know it. After all, Higgsfield was an AI-media company. What really
        fascinated me was tweaking bolts on a robot part and nerding out on{" "}
        <a
          href="https://www.pi.website/"
          target="_blank"
          rel="noopener noreferrer"
        >
          π intelligence
        </a>{" "}
        papers.
      </p>,
    ],
  },
];
