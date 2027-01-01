// The images of the next questions are loaded before the questions are
// shown (SWR-APP-129). In the pilot, the SVG text of every image travels in
// the JavaScript bundle with its release (ADR-011), so the app holds the
// images of all its questions and road signs from its start, and a question
// draws its images from that text in its first render, without a stand-in.
// The system test case TC-APP-098 measures the time to the next question on
// the reference device (WP-038).
import { describe, expect, it } from '@jest/globals';
import { parseRelease, type ContentRelease } from '@teoriproffs/content-schema';
import { render, screen } from '@testing-library/react-native';

import { ContentImage } from './ContentImage';
import { frameCorner, imageXml } from './images';
import { bundledReleases } from './releases';

/** The images that a question names, for the question itself and for its answer options. */
function imagesOf(question: ContentRelease['questions'][number]): string[] {
  const files = question.media?.type === 'image' ? [question.media.file] : [];
  for (const option of question.options) {
    if (option.image !== undefined) files.push(option.image.file);
  }
  return files;
}

type Element = ReturnType<typeof screen.getByTestId>;

/** The types of the host elements under an element, such as RNSVGPath for a drawn shape. */
function hostTypes(element: Element): string[] {
  return element.children.flatMap((child) =>
    typeof child === 'string' ? [] : [child.type, ...hostTypes(child)],
  );
}

const releases = bundledReleases()
  .map(parseRelease)
  .map((release) => [release.package.id, release] as const);

describe('the images of the next questions (SWR-APP-129)', () => {
  it.each(releases)(
    'are held from the start of the app for every question and road sign of %s',
    (packageId, release) => {
      const files = [
        ...release.questions.flatMap(imagesOf),
        ...release.roadSigns.map((sign) => sign.image),
      ];

      for (const file of files) expect(imageXml(packageId, file)).toMatch(/^<svg[\s>]/);
    },
  );

  it('are drawn from the text that the app holds, in the first render of the question', async () => {
    await render(
      <ContentImage
        packageId="test"
        file="media/sign-z1.svg"
        alt={{ text: 'Testmärke Z1', language: 'sv' }}
        testID="image"
      />,
    );

    const image = screen.getByRole('image', { name: 'Testmärke Z1' });
    expect(image).toHaveProp('testID', 'image');
    expect(screen.queryByTestId('image-missing')).not.toBeOnTheScreen();
    // The triangle and the text of the SVG, drawn by react-native-svg.
    expect(hostTypes(image)).toEqual(
      expect.arrayContaining(['RNSVGSvgView', 'RNSVGPath', 'RNSVGText']),
    );
  });
});

describe('the corners of a plate', () => {
  /** A plate of 200 by 100 with a straight ground, and over it a frame that begins with the given side. */
  const plate = (frame: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><path d="M0 0h200v100h-200v-100z" fill="#005596"/><path d="${frame}" fill="#ffffff"/></svg>`;

  it('are those of its white frame, whichever side the frame begins with', () => {
    expect(frameCorner(plate('M10 0h180c5.5 0 10 4.5 10 10v80z'))).toBeCloseTo(0.1);
    expect(frameCorner(plate('M190 100h-180c-5.5 0-10-4.5-10-10v-80z'))).toBeCloseTo(0.1);
    expect(frameCorner(plate('M0 10v80c0 5.5 4.5 10 10 10h180z'))).toBeCloseTo(0.1);
  });

  it('are unknown when what lies on the plate is no frame round it, or there is no plate', () => {
    expect(frameCorner(plate('M50 20h60c5.5 0 10 4.5 10 10v40z'))).toBeUndefined();
    expect(
      frameCorner('<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="5"/></svg>'),
    ).toBeUndefined();
  });
});
