import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * @typedef {Object} WorkItem
 * @property {string} id
 * @property {string} title
 * @property {string} cover
 * @property {string[]} genres
 * @property {string} lastChapterUrl
 * @property {number} [lastChapterNumber]
 */

/**
 * Grid responsive of work cards.
 * @param {{ items: WorkItem[] }} props
 */
export default function WorksGrid({ items = [] }) {
  return (
    <div className="grid gap-6 sm:gap-7 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item) => (
        <WorkCard key={item.id} {...item} />
      ))}
    </div>
  );
}

export function WorkCard({ title, cover, genres = [], lastChapterUrl, lastChapterNumber }) {
  const prefersReducedMotion = useReducedMotion();
  const [isHover, setHover] = React.useState(false);

  const ease = [0.2, 0.8, 0.2, 1];

  const cardVariants = {
    rest: { scale: 1 },
    hover: prefersReducedMotion ? { scale: 1 } : { scale: 1.02, transition: { type: 'spring', stiffness: 260, damping: 20 } },
  };

  const imageVariants = {
    rest: { scale: 1 },
    hover: prefersReducedMotion ? { scale: 1 } : { scale: 1.06, transition: { duration: 0.35, ease } },
  };

  const overlayVariants = {
    rest: { opacity: 0 },
    hover: { opacity: 0.55, transition: { duration: 0.25, ease } },
  };

  const titleVariants = {
    rest: { y: 0, opacity: 0.95 },
    hover: { y: -8, opacity: 1, transition: { duration: 0.24, ease } },
  };

  const metaVariants = {
    rest: { opacity: 0, y: 10 },
    hover: { opacity: 1, y: 0, transition: { duration: 0.22, ease } },
  };

  const buttonVariants = {
    rest: { opacity: 0, y: 12 },
    hover: { opacity: 1, y: 0, transition: { duration: 0.22, ease, delay: 0.08 } },
  };

  const listVariants = {
    rest: { transition: { staggerChildren: 0, staggerDirection: 1 } },
    hover: { transition: { staggerChildren: 0.035, staggerDirection: 1 } },
  };

  const itemVariants = {
    rest: { opacity: 0, y: 6 },
    hover: { opacity: 1, y: 0, transition: { duration: 0.18, ease } },
  };

  const chapterLabel =
    typeof lastChapterNumber === 'number'
      ? `Dernier Chapitre (Ch. ${lastChapterNumber})`
      : 'Dernier Chapitre';

  return (
    <motion.article
      className="relative overflow-hidden rounded-2xl shadow-[0_8px_28px_rgba(0,0,0,.25)] bg-neutral-900/50 ring-1 ring-white/10"
      variants={cardVariants}
      initial="rest"
      animate={isHover ? 'hover' : 'rest'}
      onHoverStart={() => setHover(true)}
      onHoverEnd={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      tabIndex={0}
    >
      {/* Background image */}
      <div className="relative aspect-[2/3] w-full">
        <motion.img
          src={cover}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover"
          variants={imageVariants}
          draggable={false}
        />

        {/* Dark overlay */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"
          variants={overlayVariants}
          aria-hidden="true"
        />

        {/* Bottom content */}
        <div className="absolute inset-0 flex items-end">
          <div className="w-full p-4 sm:p-5">
            {/* Title */}
            <motion.h3
              className="text-white font-extrabold text-lg leading-snug drop-shadow-md line-clamp-2"
              variants={titleVariants}
            >
              {title}
            </motion.h3>

            {/* Genres + Button */}
            <motion.div className="mt-2" variants={metaVariants}>
              {genres?.length > 0 && (
                <motion.ul className="flex flex-wrap gap-2" variants={listVariants}>
                  {genres.slice(0, 6).map((g) => (
                    <motion.li
                      key={g}
                      variants={itemVariants}
                      className="text-[12px] text-white/95 border border-white/25 rounded-full px-3 py-1 backdrop-blur-sm bg-white/10"
                    >
                      {g}
                    </motion.li>
                  ))}
                </motion.ul>
              )}

              {lastChapterUrl && (
                <motion.div variants={buttonVariants} className="mt-3">
                  <Link
                    to={lastChapterUrl}
                    className="inline-flex items-center justify-center w-full sm:w-auto rounded-xl px-4 py-2.5 font-semibold text-white shadow-lg bg-white/15 hover:bg-white/25 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                    aria-label={chapterLabel}
                  >
                    {chapterLabel}
                  </Link>
                </motion.div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
